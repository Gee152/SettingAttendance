import { Router, Request, Response } from "express"
import crypto from "crypto"
import { CreateContactController, DeleteContactController, GetContactController, UpdateContactController, ListContactController } from "../controller/contact"
import { AppDataSource } from "../../data-source"
import { ContactEntity } from "../../infra/database/entity/contact.entity"

class contactRouter {
  private router: Router

  constructor() {
    this.router = Router()

    this.router.post('/createContact', new CreateContactController().createContact)
    this.router.post('/getContact', new GetContactController().getContact)
    this.router.post('/listContact', new ListContactController().listContact)
    this.router.post('/updateContact', new UpdateContactController().updateContact)
    this.router.post('/deleteContact', new DeleteContactController().deleteContact)
    this.router.post('/importContacts', async (req: Request, res: Response) => {
      try {
        const body = req.body
        const rawLeads: any[] = Array.isArray(body)
          ? body
          : Array.isArray(body?.leads)
            ? body.leads
            : body?.nome_lead
              ? [body]
              : []

        if (rawLeads.length === 0) {
          return res.status(400).json({ error: { message: 'Nenhum lead informado para importação.' } })
        }

        const userID = String(body?.userID || 'system-import')
        const defaultSegment = String(body?.segment || 'SITES_SERVICOS_ONLINE')
        const now = new Date()

        const entities = rawLeads.map((item) => {
          const rawWhatsapp = String(item.whatsapp_verificado || item.link_atual_bio || '').trim()
          const digits = rawWhatsapp.replace(/\D/g, '')
          const phoneNumber = digits.length >= 8 && digits.length <= 15 ? digits : null
          const tags = [item.segmento_principal, item.temperatura_lead, item.status_crm]
            .filter(Boolean)
            .map((t: unknown) => String(t).trim())

          return new ContactEntity(
            crypto.randomUUID(),
            String(item.userID || userID),
            phoneNumber,
            String(item.nome_lead || item.name || 'Lead Importado').slice(0, 120),
            tags.length > 0 ? tags : null,
            now,
            now,
            String(item.segment || defaultSegment),
            rawWhatsapp ? rawWhatsapp.slice(0, 255) : null,
            item,
          )
        })

        const repository = AppDataSource.getRepository(ContactEntity)
        const saved = await repository.save(entities)
        return res.status(200).json({ imported: saved.length, contacts: saved, error: null })
      } catch (err: any) {
        return res.status(500).json({ error: { message: err?.message || 'Erro ao importar leads.' } })
      }
    })
  }

  getRouter(): Router {
    return this.router
  }
}

export {
  contactRouter
}