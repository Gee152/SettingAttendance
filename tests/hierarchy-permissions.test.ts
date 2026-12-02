import "reflect-metadata";
import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { UserRole, normalizeUserRole } from "../src/domain/association/association";
import { UserTokenPayload } from "../src/domain/association/UserTokenPayload";
import { getDefaultPermissionFlagsForRole } from "../src/infra/database/permission";
import { buildVisibilityScope, canAccessProposal } from "../src/domain/ucio/proposal";
import { ProposalAssociation, ProposalStatus } from "../src/domain/association/proposal";
import { AppDataSource } from "../src/data-source";

describe("Backend Step 1 — Hierarquia de Papéis, Permissões Padrão & JWT Payload", () => {
  after(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  it("normalizeUserRole deve mapear papéis novos e legados ('0', '1', '2') corretamente", () => {
    assert.equal(normalizeUserRole("ROOT"), UserRole.ROOT);
    assert.equal(normalizeUserRole("1"), UserRole.ROOT);
    assert.equal(normalizeUserRole("Admin"), UserRole.ROOT);
    assert.equal(normalizeUserRole("GERENTE"), UserRole.GERENTE);
    assert.equal(normalizeUserRole("SUPERVISOR"), UserRole.SUPERVISOR);
    assert.equal(normalizeUserRole("VENDEDOR"), UserRole.VENDEDOR);
    assert.equal(normalizeUserRole("0"), UserRole.VENDEDOR);
    assert.equal(normalizeUserRole("2"), UserRole.VENDEDOR);
    assert.equal(normalizeUserRole(undefined), UserRole.VENDEDOR);
  });

  it("VENDEDOR deve receber permissão apenas no módulo 'kanban' e bloqueio nos demais módulos", () => {
    const kanban = getDefaultPermissionFlagsForRole("kanban", UserRole.VENDEDOR);
    const dashboard = getDefaultPermissionFlagsForRole("dashboard", UserRole.VENDEDOR);
    const proposals = getDefaultPermissionFlagsForRole("proposals", UserRole.VENDEDOR);
    const settings = getDefaultPermissionFlagsForRole("settings", UserRole.VENDEDOR);

    assert.deepEqual(kanban, { canRead: true, canWrite: true, canDelete: false });
    assert.deepEqual(dashboard, { canRead: false, canWrite: false, canDelete: false });
    assert.deepEqual(proposals, { canRead: false, canWrite: false, canDelete: false });
    assert.deepEqual(settings, { canRead: false, canWrite: false, canDelete: false });
  });

  it("SUPERVISOR deve acessar dashboard, kanban, proposals e contacts sem acesso a settings", () => {
    assert.deepEqual(getDefaultPermissionFlagsForRole("dashboard", UserRole.SUPERVISOR), {
      canRead: true,
      canWrite: true,
      canDelete: false,
    });
    assert.deepEqual(getDefaultPermissionFlagsForRole("proposals", UserRole.SUPERVISOR), {
      canRead: true,
      canWrite: true,
      canDelete: false,
    });
    assert.deepEqual(getDefaultPermissionFlagsForRole("settings", UserRole.SUPERVISOR), {
      canRead: false,
      canWrite: false,
      canDelete: false,
    });
  });

  it("GERENTE e ROOT devem receber acesso total aos módulos", () => {
    assert.deepEqual(getDefaultPermissionFlagsForRole("settings", UserRole.GERENTE), {
      canRead: true,
      canWrite: true,
      canDelete: true,
    });
    assert.deepEqual(getDefaultPermissionFlagsForRole("dashboard", UserRole.ROOT), {
      canRead: true,
      canWrite: true,
      canDelete: true,
    });
  });

  it("UserTokenPayload deve carregar role e supervisorID no token JWT", () => {
    const payload = new UserTokenPayload(
      "user-vendedor-1",
      "Elisabeth Wayne",
      "elisabeth@settingcrm.com.br",
      UserRole.VENDEDOR,
      "sup-daniel-1"
    );
    assert.equal(payload.role, UserRole.VENDEDOR);
    assert.equal(payload.supervisorID, "sup-daniel-1");
  });

  it("buildVisibilityScope e canAccessProposal devem isolar VENDEDOR, SUPERVISOR (equipe) e liberar níveis acima", () => {
    const dummyProposal = (broker: string, supervisor: string) =>
      new ProposalAssociation(
        "p1", "Rua A", "OP", "Titular", false, null, new Date(), "123", null, "PROP-1",
        "11999999999", "01000000", "10", "SP", "11999999999", "a@a.com",
        new Date(), new Date(), new Date(), 1000, "Lead", "Plano", "PME", "SP",
        broker, 50, supervisor, ProposalStatus.APROVADO, new Date(), new Date()
      );

    const pElisabeth = dummyProposal("Elisabeth Wayne", "Daniel Craio");
    const pFelicia = dummyProposal("Felicia Raspet", "Daniel Craio");
    const pNatanael = dummyProposal("Natanael Donowan", "Diretoria");

    const sellerScope = buildVisibilityScope({ name: "Elisabeth Wayne", role: UserRole.VENDEDOR });
    assert.equal(canAccessProposal(pElisabeth, sellerScope), true);
    assert.equal(canAccessProposal(pFelicia, sellerScope), false);
    assert.equal(canAccessProposal(pNatanael, sellerScope), false);

    const supScope = buildVisibilityScope({
      name: "Daniel Craio",
      role: UserRole.SUPERVISOR,
      teamBrokerNames: ["Daniel Craio", "Elisabeth Wayne", "Felicia Raspet", "Lucas Vendedor Silva"],
    });
    assert.equal(canAccessProposal(pElisabeth, supScope), true);
    assert.equal(canAccessProposal(pFelicia, supScope), true);
    assert.equal(canAccessProposal(pNatanael, supScope), false);

    const managerScope = buildVisibilityScope({ name: "Natanael Donowan", role: UserRole.GERENTE });
    const rootScope = buildVisibilityScope({ name: "gabriel victor camara campos", role: UserRole.ROOT });
    assert.equal(canAccessProposal(pElisabeth, managerScope), true);
    assert.equal(canAccessProposal(pNatanael, rootScope), true);
  });
});

