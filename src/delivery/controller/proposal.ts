import { Request, Response } from 'express'
import {
  CreateProposalUseCaseRequest,
  GetProposalUseCaseRequest,
  UpdateProposalUseCaseRequest,
  DeleteProposalUseCaseRequest,
  ListProposalUseCaseRequest,
  buildVisibilityScope
} from "../../domain/ucio/proposal"
import { 
  CreateProposalUseCase, 
  GetProposalUseCase, 
  UpdateProposalUseCase, 
  DeleteProposalUseCase, 
  ListProposalUseCase 
} from "../../domain/usecase/ProposalUseCase"
import {
  ParseProposalPdfUseCase,
  ParseProposalPdfUseCaseRequest
} from "../../domain/usecase/ParseProposalPdfUseCase"
import {
  CreateContractUploadUrlUseCase,
  CreateContractUploadUrlUseCaseRequest
} from "../../domain/usecase/CreateContractUploadUrlUseCase"
import { UserRole } from "../../domain/association/association"
import { SuccessResponse } from "../response/response"

class CreateProposalController {
    async createProposal(req: Request, res: Response): Promise<void> {
        const { address, codOperator, holder, dependents, dependentsList,
            dateOfBirth, cpf, identity, proposalNumber, whatsapp, 
            zipCode, numberResident, UF, contact, email, 
            contractReadjustment, contractImplementation, billExpiration, 
            contractPrice, lead, plan, typeOfContract, office, 
            broker, admFee, supervisor, status } = req.body

        let effectiveBroker = broker
        let effectiveSupervisor = supervisor

        if (req.authUser?.role === UserRole.VENDEDOR) {
            effectiveBroker = req.authUser.name
            effectiveSupervisor = req.authUser.supervisorName || supervisor
        } else if (req.authUser?.role === UserRole.SUPERVISOR) {
            effectiveBroker = broker || req.authUser.name
            effectiveSupervisor = supervisor || req.authUser.name
        }

        const ucReq = new CreateProposalUseCaseRequest(
            address, codOperator, holder, 
            dependents, dependentsList, dateOfBirth, cpf, 
            identity, proposalNumber, whatsapp,
            zipCode, numberResident, UF, contact, 
            email, contractReadjustment, contractImplementation, 
            billExpiration, contractPrice, lead,
            plan, typeOfContract, office, 
            effectiveBroker, admFee, effectiveSupervisor, status
        )
        const usecase = new CreateProposalUseCase()
        const ucRes = await usecase.execute(ucReq)
        new SuccessResponse().success(res, ucRes)
    }
}

class GetProposalController {
    async getProposal(req: Request, res: Response): Promise<void> {
        const { proposalID } = req.body
        const scope = buildVisibilityScope(req.authUser)
        const ucReq = new GetProposalUseCaseRequest(proposalID, scope)
        const usecase = new GetProposalUseCase()
        const ucRes = await usecase.execute(ucReq)
        new SuccessResponse().success(res, ucRes)
    }
}

class UpdateProposalController {
    async updateProposal(req: Request, res: Response): Promise<void> {
        const {
            proposalID, address, codOperator, holder, dependents, dependentsList, dateOfBirth,
            cpf, identity, proposalNumber, whatsapp, zipCode,
            numberResident, UF, contact, email, contractReadjustment,
            contractImplementation, billExpiration, contractPrice, lead,
            plan, typeOfContract, office, broker, admFee, supervisor, status 
            } = req.body

        const scope = buildVisibilityScope(req.authUser)
        const ucReq = new UpdateProposalUseCaseRequest(
            proposalID, address, codOperator, holder, dependents, dependentsList, dateOfBirth,
            cpf, identity, proposalNumber, whatsapp, zipCode,
            numberResident, UF, contact, email, contractReadjustment,
            contractImplementation, billExpiration, contractPrice, lead,
            plan, typeOfContract, office, broker, admFee, supervisor, status, scope
        )

        const usecase = new UpdateProposalUseCase()
        const ucRes = await usecase.execute(ucReq)
        new SuccessResponse().success(res, ucRes)
    }
}

class DeleteProposalController {
    async deleteProposal(req: Request, res: Response): Promise<void> {
        const { proposalID } = req.body
        const ucReq = new DeleteProposalUseCaseRequest(proposalID)
        const usecase = new DeleteProposalUseCase()
        const ucRes = await usecase.execute(ucReq)
        new SuccessResponse().success(res, ucRes)
    }
}

class ListProposalController {
    async listProposal(req: Request, res: Response): Promise<void> {
        const { page, limit, status, holder, cpf } = req.body || {}
        const scope = buildVisibilityScope(req.authUser)
        const ucReq = new ListProposalUseCaseRequest(page, limit, status, holder, cpf, scope)
        const usecase = new ListProposalUseCase()
        const ucRes = await usecase.execute(ucReq)
        new SuccessResponse().success(res, ucRes)
    }
}

class ParseProposalPdfController {
    async parseProposalPdf(req: Request, res: Response): Promise<void> {
        const { storagePath, fileName } = req.body || {}
        const ucReq = new ParseProposalPdfUseCaseRequest(storagePath, fileName)
        const usecase = new ParseProposalPdfUseCase()
        const ucRes = await usecase.execute(ucReq)
        new SuccessResponse().success(res, ucRes)
    }
}

class CreateContractUploadUrlController {
    async createContractUploadUrl(req: Request, res: Response): Promise<void> {
        const { fileName } = req.body || {}
        const ucReq = new CreateContractUploadUrlUseCaseRequest(fileName)
        const usecase = new CreateContractUploadUrlUseCase()
        const ucRes = await usecase.execute(ucReq)
        new SuccessResponse().success(res, ucRes)
    }
}

export {
    CreateProposalController, GetProposalController, UpdateProposalController, 
    DeleteProposalController, ListProposalController, ParseProposalPdfController,
    CreateContractUploadUrlController
}
