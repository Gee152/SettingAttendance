import express from 'express'
import {
  CreateProposalController, GetProposalController, UpdateProposalController,
  DeleteProposalController, ListProposalController, ParseProposalPdfController,
  CreateContractUploadUrlController
} from "../controller/proposal"
import { requireAuth, requireRoles } from "../middleware/authMiddleware"
import { UserRole } from "../../domain/association/association"

class proposalRouter {
	private _router = express.Router()

	constructor() {
		this._router.post('/createProposal', requireAuth, new CreateProposalController().createProposal)
		this._router.post('/getProposal', requireAuth, new GetProposalController().getProposal)
		this._router.post('/listProposal', requireAuth, new ListProposalController().listProposal)
		this._router.post('/parseProposalPdf', requireAuth, new ParseProposalPdfController().parseProposalPdf)
		this._router.post('/createContractUploadUrl', requireAuth, new CreateContractUploadUrlController().createContractUploadUrl)
		this._router.post('/updatedProposal', requireAuth, new UpdateProposalController().updateProposal)
		this._router.post(
			'/deleteProposal',
			requireAuth,
			requireRoles(UserRole.SUPERVISOR, UserRole.GERENTE, UserRole.ROOT),
			new DeleteProposalController().deleteProposal
		)
	}

	public getRouter(): express.Router {
		return this._router
	}
}

export { proposalRouter }
