import { Request, Response } from "express"
import { CreateContactUseCaseRequest, GetContactUseCaseRequest, UpdateContactUseCaseRequest, DeleteContactUseCaseRequest, ListContactUseCaseRequest } from "../../domain/ucio/contact"
import { CreateContactUseCase, GetContactUseCase, UpdateContactUseCase, DeleteContactUseCase, ListContactUseCase } from "../../domain/usecase/ContactUseCase"
import { SuccessResponse } from "../response/response"

class CreateContactController {
  async createContact(req: Request, res: Response): Promise<void> {
      const { userID, name, phoneNumber, phone, tags } = req.body
      const safePhone = String(phoneNumber || phone || "").slice(0, 15)
      const safeTags = Array.isArray(tags)
        ? tags.join(", ").slice(0, 120)
        : tags
          ? String(tags).slice(0, 120)
          : null
      const ucReq = new CreateContactUseCaseRequest(userID || "system", name, safePhone, safeTags as any)
      const usecase = new CreateContactUseCase()
      const ucRes = await usecase.execute(ucReq)
      new SuccessResponse().success(res, ucRes)
  }
}

class GetContactController {
  async getContact(req: Request, res: Response): Promise<void> {
    const { contactID } = req.body
    const ucReq = new GetContactUseCaseRequest(contactID)
    const usecase = new GetContactUseCase()
    const ucRes = await usecase.execute(ucReq)
    new SuccessResponse().success(res, ucRes)
  }
}

class UpdateContactController {
  async updateContact(req: Request, res: Response): Promise<void> {
    const { contactID, userID, name, phoneNumber, tags } = req.body
    const ucReq = new UpdateContactUseCaseRequest(contactID, userID, name, phoneNumber, tags)
    const usecase = new UpdateContactUseCase()
    const ucRes = await usecase.execute(ucReq)
    new SuccessResponse().success(res, ucRes)
  }
}

class DeleteContactController {
  async deleteContact(req: Request, res: Response): Promise<void> {
    const { contactID } = req.body
    const ucReq = new DeleteContactUseCaseRequest(contactID)
    const usecase = new DeleteContactUseCase()
    const ucRes = await usecase.execute(ucReq)
    new SuccessResponse().success(res, ucRes)
  }
}

class ListContactController {
  async listContact(_req: Request, res: Response): Promise<void> {
    const ucReq = new ListContactUseCaseRequest()
    const usecase = new ListContactUseCase()
    const ucRes = await usecase.execute(ucReq)
    new SuccessResponse().success(res, ucRes)
  }
}

export {
  CreateContactController, GetContactController, UpdateContactController, DeleteContactController, ListContactController
}
