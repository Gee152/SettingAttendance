import { describe, it } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const BASE_URL = process.env.API_URL || "http://localhost:3333";
const JWT_SECRET = process.env.JWT_SECRET || "segredo_muitodificil";

function signTestToken(userID: string, name: string, email: string, role: string, supervisorID: string | null = null): string {
  return jwt.sign({ userID, name, email, role, supervisorID }, JWT_SECRET, { expiresIn: "1h" });
}

async function postJson<T = any>(path: string, body: unknown = {}, token?: string): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

const ROOT_TOKEN = signTestToken(
  "ae2a2837-59e0-462a-9216-2b40050de91d",
  "gabriel victor camara campos",
  "gabrielvictos152@gmail.com",
  "ROOT"
);

const SUPERVISOR_DANIEL_TOKEN = signTestToken(
  "a1000000-0000-0000-0000-000000000001",
  "Daniel Cavalcanti",
  "daniel.cavalcanti@settingcrm.com.br",
  "SUPERVISOR",
  "a1000000-0000-0000-0000-000000000002"
);

const SELLER_ELISABETE_TOKEN = signTestToken(
  "a1000000-0000-0000-0000-000000000003",
  "Elisabete Wanderley",
  "elisabete.wanderley@settingcrm.com.br",
  "VENDEDOR",
  "a1000000-0000-0000-0000-000000000001"
);

describe("Backend Integration — Endpoints, Hierarquia RBAC & Persistência PostgreSQL", () => {
  it("POST /listProposal sem JWT deve retornar 401 Unauthorized", async () => {
    const { status } = await postJson("/listProposal", {});
    assert.equal(status, 401);
  });

  it("VENDEDOR deve ver SOMENTE suas próprias propostas e ser bloqueado (403) ao tentar deletar", async () => {
    const { status, data } = await postJson("/listProposal", {}, SELLER_ELISABETE_TOKEN);
    assert.equal(status, 200);
    assert.equal(data.error, null);
    assert.ok(data.proposals.length > 0);

    for (const p of data.proposals) {
      assert.equal(p.broker.toLowerCase(), "elisabete wanderley");
    }

    const delAttempt = await postJson("/deleteProposal", { proposalID: data.proposals[0].proposalID }, SELLER_ELISABETE_TOKEN);
    assert.equal(delAttempt.status, 403);
  });

  it("SUPERVISOR deve ver vendas da sua equipe de vendedores e próprias, sem ver vendas fora da equipe", async () => {
    const { status, data } = await postJson("/listProposal", {}, SUPERVISOR_DANIEL_TOKEN);
    assert.equal(status, 200);
    assert.equal(data.error, null);
    assert.ok(data.proposals.length > 0);

    const allowedTeam = new Set([
      "daniel cavalcanti",
      "elisabete wanderley",
      "fernanda vasconcelos",
      "lucas bezerra da silva",
    ]);

    for (const p of data.proposals) {
      const supOk = (p.supervisor || "").toLowerCase() === "daniel cavalcanti";
      const brokerOk = allowedTeam.has((p.broker || "").toLowerCase());
      assert.ok(supOk || brokerOk, `Proposta fora da equipe do supervisor retornada: ${p.proposalNumber}`);
    }
  });

  it("ROOT deve ver todas as propostas ativas (>10), incluindo contratos de 1 e 2 anos", async () => {
    const { status, data } = await postJson("/listProposal", {}, ROOT_TOKEN);
    assert.equal(status, 200);
    assert.equal(data.error, null);
    assert.ok(Array.isArray(data.proposals));
    assert.ok(data.proposals.length > 10, `Esperado > 10 propostas, recebido ${data.proposals.length}`);

    const prop1Ano = data.proposals.find((p: any) => p.proposalNumber === "PROP-2025-101");
    const prop2Anos = data.proposals.find((p: any) => p.proposalNumber === "PROP-2024-201");

    assert.ok(prop1Ano, "Contrato de 1 ano (PROP-2025-101) deve estar presente na listagem");
    assert.ok(prop2Anos, "Contrato de 2 anos (PROP-2024-201) deve estar presente na listagem");
  });

  it("POST /listProposal deve respeitar paginação explícita (page e limit) e filtro por status", async () => {
    const { status, data } = await postJson("/listProposal", { page: 1, limit: 3, status: "APROVADO" }, ROOT_TOKEN);
    assert.equal(status, 200);
    assert.equal(data.error, null);
    assert.equal(data.proposals.length, 3);
    assert.equal(data.limit, 3);
    assert.equal(data.page, 1);
    for (const p of data.proposals) {
      assert.equal(p.status, "APROVADO");
    }
  });

  it("POST /listUsers deve listar os corretores, supervisores e gerentes com supervisorID", async () => {
    const { status, data } = await postJson("/listUsers", {}, ROOT_TOKEN);
    assert.equal(status, 200);
    assert.equal(data.error, null);
    assert.ok(Array.isArray(data.users));
    assert.ok(data.users.length >= 6);

    const elisabete = data.users.find((u: any) => u.email === "elisabete.wanderley@settingcrm.com.br");
    assert.ok(elisabete);
    assert.equal(elisabete.role, "VENDEDOR");
    assert.equal(elisabete.supervisorID, "a1000000-0000-0000-0000-000000000001");
  });

  it("POST /listStepProspecto deve retornar o histórico de auditoria e alertas de reajuste do contrato", async () => {
    const { status, data } = await postJson(
      "/listStepProspecto",
      { proposalId: "c1000001-0000-0000-0000-000000000001" },
      ROOT_TOKEN
    );
    assert.equal(status, 200);
    assert.equal(data.error, null);
    assert.ok(Array.isArray(data.stepsProspecto));
    assert.ok(data.stepsProspecto.length >= 2);
  });

  it("Ciclo E2E CRUD (create -> get -> update -> soft delete) deve persistir corretamente no PostgreSQL", async () => {
    const uniqueNum = `PROP-INT-${Date.now()}`;

    const createRes = await postJson(
      "/createProposal",
      {
        address: "Rua da Integração, 100",
        codOperator: "BRAD-INT-01",
        holder: "Cliente Teste Integracao QA",
        dependents: false,
        dateOfBirth: "1990-05-10",
        cpf: "999.888.777-66",
        identity: "RG-998877",
        proposalNumber: uniqueNum,
        whatsapp: "11999990000",
        zipCode: "01001000",
        numberResident: "100",
        UF: "SP",
        contact: "(11) 99999-0000",
        email: "qa.integration@settingcrm.com",
        contractReadjustment: "2027-11-10",
        contractImplementation: "2026-11-10",
        billExpiration: "2026-12-10",
        contractPrice: 3500.0,
        lead: "QA Suite",
        plan: "Bradesco Saúde Top",
        typeOfContract: "Individual",
        office: "Matriz SP",
        broker: "Daniel Craio",
        admFee: 150.0,
        supervisor: "gabriel victor camara campos",
        status: "PENDENTE",
      },
      ROOT_TOKEN
    );

    assert.equal(createRes.status, 200);
    assert.equal(createRes.data.error, null);
    const createdId = createRes.data.proposal?.proposalID;
    assert.ok(createdId);

    const getRes = await postJson("/getProposal", { proposalID: createdId }, ROOT_TOKEN);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.data.proposal.proposalNumber, uniqueNum);

    const updateRes = await postJson(
      "/updatedProposal",
      {
        proposalID: createdId,
        address: "Rua da Integração, 100",
        codOperator: "BRAD-INT-01",
        holder: "Cliente Teste Integracao QA Atualizado",
        dependents: false,
        dateOfBirth: "1990-05-10",
        cpf: "999.888.777-66",
        identity: "RG-998877",
        proposalNumber: uniqueNum,
        whatsapp: "11999990000",
        zipCode: "01001000",
        numberResident: "100",
        UF: "SP",
        contact: "(11) 99999-0000",
        email: "qa.integration@settingcrm.com",
        contractReadjustment: "2027-11-10",
        contractImplementation: "2026-11-10",
        billExpiration: "2026-12-10",
        contractPrice: 4100.0,
        lead: "QA Suite",
        plan: "Bradesco Saúde Top",
        typeOfContract: "Individual",
        office: "Matriz SP",
        broker: "Daniel Craio",
        admFee: 150.0,
        supervisor: "gabriel victor camara campos",
        status: "APROVADO",
      },
      ROOT_TOKEN
    );
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.data.error, null);
    assert.equal(updateRes.data.proposal.status, "APROVADO");

    const delRes = await postJson("/deleteProposal", { proposalID: createdId }, ROOT_TOKEN);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.data.error, null);

    const listAfter = await postJson("/listProposal", { holder: "Cliente Teste Integracao QA" }, ROOT_TOKEN);
    const found = listAfter.data.proposals.find((p: any) => p.proposalID === createdId);
    assert.equal(found, undefined);
  });
});
