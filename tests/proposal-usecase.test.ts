import "reflect-metadata";
import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { ListProposalUseCase, GetProposalUseCase, DeleteProposalUseCase } from "../src/domain/usecase/ProposalUseCase";
import { ListProposalUseCaseRequest, GetProposalUseCaseRequest, DeleteProposalUseCaseRequest } from "../src/domain/ucio/proposal";
import { ListProposalRepository, GetProposalRepository, DeleteProposalRepository } from "../src/domain/repository/proposal";
import { GetProposalValidate, DeleteProposalValidate } from "../src/domain/validate/proposal";
import { ProposalAssociation, ProposalStatus } from "../src/domain/association/proposal";
import { AppDataSource } from "../src/data-source";

function buildMockProposal(overrides: Partial<ProposalAssociation> = {}): ProposalAssociation {
  return new ProposalAssociation(
    overrides.proposalID ?? "c1000001-0000-0000-0000-000000000001",
    overrides.address ?? "Av. Paulista, 1754",
    overrides.codOperator ?? "BRAD-SP-01",
    overrides.holder ?? "Engenharia & Obras Paulistas LTDA",
    overrides.dependents ?? false,
    overrides.dependentsList ?? [],
    overrides.dateOfBirth ?? new Date("1985-05-20"),
    overrides.cpf ?? "123.456.789-10",
    overrides.identity ?? "RG-88776655",
    overrides.proposalNumber ?? "PROP-2025-101",
    overrides.whatsapp ?? "11988881234",
    overrides.zipCode ?? "01310200",
    overrides.numberResident ?? "1754",
    overrides.UF ?? "SP",
    overrides.contact ?? "(11) 98888-1234",
    overrides.email ?? "diretoria@obraspaulistas.com.br",
    overrides.contractReadjustment ?? new Date("2026-11-15"),
    overrides.contractImplementation ?? new Date("2025-11-10"),
    overrides.billExpiration ?? new Date("2026-11-20"),
    overrides.contractPrice ?? 16800,
    overrides.lead ?? "Indicação Corporativa",
    overrides.plan ?? "Bradesco Saúde Top Nacional Flex",
    overrides.typeOfContract ?? "PME Corporativo",
    overrides.office ?? "Matriz SP",
    overrides.broker ?? "gabriel victor camara campos",
    overrides.admFee ?? 800,
    overrides.supervisor ?? "Daniel Craio",
    overrides.status ?? ProposalStatus.APROVADO,
    overrides.createdAt ?? new Date("2025-11-05"),
    overrides.updatedAt ?? new Date("2026-11-10")
  );
}

describe("Backend — ListProposalUseCase (Paginação, Limite Padrão & Filtros)", () => {
  after(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  it("deve aplicar limit padrão de 500 e page 1 quando não informados, garantindo retorno de contratos de 1 e 2 anos", async () => {
    let capturedPage: number | undefined;
    let capturedLimit: number | undefined;

    const mockRepo = {
      async listProposal(page?: number, limit?: number) {
        capturedPage = page;
        capturedLimit = limit;
        return [
          buildMockProposal({ proposalNumber: "PROP-2026-101" }),
          buildMockProposal({ proposalNumber: "PROP-2025-101" }),
          buildMockProposal({ proposalNumber: "PROP-2024-201" }),
        ];
      },
      async countProposal() {
        return 3;
      },
    } as unknown as ListProposalRepository;

    const useCase = new ListProposalUseCase(mockRepo);
    const response = await useCase.execute(new ListProposalUseCaseRequest());

    assert.equal(capturedPage, 1);
    assert.equal(capturedLimit, 500);
    assert.equal(response.limit, 500);
    assert.equal(response.total, 3);
    assert.equal(response.error, null);
    assert.equal(response.proposals?.length, 3);
  });

  it("deve respeitar paginação e filtros explícitos (page, limit, status, holder, cpf)", async () => {
    let capturedArgs: { page?: number; limit?: number; filters?: any } = {};

    const mockRepo = {
      async listProposal(page?: number, limit?: number, filters?: any) {
        capturedArgs = { page, limit, filters };
        return [buildMockProposal({ status: ProposalStatus.EM_ANALISE })];
      },
      async countProposal(filters?: any) {
        assert.equal(filters.status, "EM_ANALISE");
        return 1;
      },
    } as unknown as ListProposalRepository;

    const useCase = new ListProposalUseCase(mockRepo);
    const req = new ListProposalUseCaseRequest(2, 25, "EM_ANALISE", "Engenharia", "123.456.789-10");
    const response = await useCase.execute(req);

    assert.equal(capturedArgs.page, 2);
    assert.equal(capturedArgs.limit, 25);
    assert.deepEqual(capturedArgs.filters, {
      status: "EM_ANALISE",
      holder: "Engenharia",
      cpf: "123.456.789-10",
      scope: undefined,
    });
    assert.equal(response.page, 2);
    assert.equal(response.limit, 25);
    assert.equal(response.total, 1);
    assert.equal(response.error, null);
  });

  it("deve retornar lista vazia e total 0 quando não há propostas no banco", async () => {
    const mockRepo = {
      async listProposal() {
        return [];
      },
      async countProposal() {
        return 0;
      },
    } as unknown as ListProposalRepository;

    const useCase = new ListProposalUseCase(mockRepo);
    const response = await useCase.execute(new ListProposalUseCaseRequest());

    assert.deepEqual(response.proposals, []);
    assert.equal(response.total, 0);
    assert.equal(response.error, null);
  });

  it("deve capturar exceções do repositório e retornar InternalServerError sem quebrar a aplicação", async () => {
    const mockRepo = {
      async listProposal() {
        throw new Error("Connection refused");
      },
      async countProposal() {
        return 0;
      },
    } as unknown as ListProposalRepository;

    const useCase = new ListProposalUseCase(mockRepo);
    const response = await useCase.execute(new ListProposalUseCaseRequest());

    assert.equal(response.proposals, null);
    assert.ok(response.error);
    assert.match(response.error.message, /Connection refused/);
  });
});

describe("Backend — GetProposalUseCase & DeleteProposalUseCase", () => {
  it("deve retornar PreconditionError quando proposalID não existe", async () => {
    const mockValidate = {
      async getProposalValidate() {
        return null;
      },
    } as unknown as GetProposalValidate;

    const mockRepo = {
      async getProposal() {
        return null;
      },
    } as unknown as GetProposalRepository;

    const useCase = new GetProposalUseCase(mockValidate, mockRepo);
    const response = await useCase.execute(new GetProposalUseCaseRequest("non-existent-id"));

    assert.equal(response.proposal, null);
    assert.ok(response.error);
    assert.match(response.error.message, /não encontrada/i);
  });

  it("deve acionar soft delete no repositório e retornar error=null", async () => {
    let deletedId = "";
    const mockValidate = {
      async deleteProposalValidate() {
        return null;
      },
    } as unknown as DeleteProposalValidate;

    const mockRepo = {
      async deleteProposal(id: string) {
        deletedId = id;
      },
    } as unknown as DeleteProposalRepository;

    const useCase = new DeleteProposalUseCase(mockValidate, mockRepo);
    const response = await useCase.execute(new DeleteProposalUseCaseRequest("uuid-123"));

    assert.equal(deletedId, "uuid-123");
    assert.equal(response.error, null);
  });
});
