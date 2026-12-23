import { randomUUID } from 'crypto'
import { InternalServerError, PreconditionError, TAG_INTERNAL_SERVER_ERROR } from '../association/error'

export class CreateContractUploadUrlUseCaseRequest {
  fileName?: string

  constructor(fileName?: string) {
    this.fileName = fileName
  }
}

export class CreateContractUploadUrlUseCaseResponse {
  data: { signedUrl: string; storagePath: string } | null
  error: InternalServerError | PreconditionError | null

  constructor(
    data: { signedUrl: string; storagePath: string } | null,
    error: InternalServerError | PreconditionError | null
  ) {
    this.data = data
    this.error = error
  }
}

export class CreateContractUploadUrlUseCase {
  async execute(
    req: CreateContractUploadUrlUseCaseRequest
  ): Promise<CreateContractUploadUrlUseCaseResponse> {
    try {
      const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '')
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      const bucket = process.env.SUPABASE_CONTRACTS_BUCKET || 'contracts'

      if (!supabaseUrl || !serviceKey) {
        return new CreateContractUploadUrlUseCaseResponse(
          null,
          new PreconditionError(
            'Supabase Storage não configurado (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).'
          )
        )
      }

      const safeBase = (req.fileName || 'proposta.pdf')
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(-80)
      const storagePath = `proposals/${Date.now()}-${randomUUID()}-${safeBase}`

      const res = await fetch(
        `${supabaseUrl}/storage/v1/object/upload/sign/${bucket}/${storagePath}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${serviceKey}`,
            apikey: serviceKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }
      )

      if (!res.ok) {
        return new CreateContractUploadUrlUseCaseResponse(
          null,
          new PreconditionError(`Falha ao gerar URL de upload no Storage (HTTP ${res.status}).`)
        )
      }

      const json = (await res.json()) as { url?: string }
      if (!json?.url) {
        return new CreateContractUploadUrlUseCaseResponse(
          null,
          new PreconditionError('Supabase Storage não retornou a URL assinada.')
        )
      }

      const signedUrl = json.url.startsWith('http')
        ? json.url
        : `${supabaseUrl}/storage/v1${json.url}`

      return new CreateContractUploadUrlUseCaseResponse({ signedUrl, storagePath }, null)
    } catch (error: any) {
      console.log(TAG_INTERNAL_SERVER_ERROR, error)
      return new CreateContractUploadUrlUseCaseResponse(
        null,
        new InternalServerError(error?.message || 'Erro ao gerar URL de upload.')
      )
    }
  }
}
