import zlib from 'zlib'
import {
  InternalServerError,
  PreconditionError,
  TAG_INTERNAL_SERVER_ERROR,
  TAG_PRE_CONDITION_ERROR
} from '../association/error'

const MAX_PDF_BYTES = 15 * 1024 * 1024 // 15 MB
const MAX_STREAM_INFLATED_BYTES = 5 * 1024 * 1024 // 5 MB per stream (anti-zip-bomb)
const MAX_TOTAL_INFLATED_BYTES = 30 * 1024 * 1024 // 30 MB total

export class ParseProposalPdfUseCaseRequest {
  storagePath: string
  fileName?: string

  constructor(storagePath: string, fileName?: string) {
    this.storagePath = storagePath
    this.fileName = fileName
  }
}

export interface ParsedProposalDependent {
  name: string
  relationship: string
  birthDate: string
  cpf: string
  rg: string
}

export interface ParseProposalPdfResult {
  structured: Record<string, any>
  proposal: Record<string, any>
  fieldsDetected: number
}

export class ParseProposalPdfUseCaseResponse {
  data: ParseProposalPdfResult | null
  error: InternalServerError | PreconditionError | null

  constructor(
    data: ParseProposalPdfResult | null,
    error: InternalServerError | PreconditionError | null
  ) {
    this.data = data
    this.error = error
  }
}

function brDateToIso(input?: string | null): string | undefined {
  if (!input) return undefined
  const trimmed = input.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
  const m = trimmed.match(/(\d{2})\/(\d{2})\/(\d{4})/)
  if (!m) return undefined
  return `${m[3]}-${m[2]}-${m[1]}`
}

function addOneYearIso(isoDate?: string): string | undefined {
  if (!isoDate) return undefined
  const d = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(d.getTime())) return undefined
  d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().split('T')[0]
}

function extractHolderFromFilename(filename?: string): string | undefined {
  if (!filename) return undefined
  const withoutExt = filename.replace(/\.[^/.]+$/, '').trim()
  const cleaned = withoutExt
    .replace(/^(proposta|contrato|ades[aã]o)\s*[-_:]?\s*/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return cleaned.length >= 3 && /[a-zA-ZÀ-ÿ]/.test(cleaned) ? cleaned : undefined
}

function parseCMap(cmapText: string): Map<number, string> {
  const map = new Map<number, string>()
  for (const b of cmapText.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const p of b[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      const code = parseInt(p[1], 16)
      const uni = p[2]
      let text = ''
      for (let i = 0; i < uni.length; i += 4) {
        text += String.fromCharCode(parseInt(uni.slice(i, i + 4), 16))
      }
      map.set(code, text)
    }
  }
  for (const b of cmapText.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const l of b[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      const start = parseInt(l[1], 16)
      const end = parseInt(l[2], 16)
      let dst = parseInt(l[3], 16)
      for (let c = start; c <= end; c++) {
        map.set(c, String.fromCharCode(dst++))
      }
    }
  }
  return map
}

function decodeHex(hex: string, cmap: Map<number, string>): string {
  let out = ''
  const step = hex.length % 4 === 0 ? 4 : 2
  for (let i = 0; i < hex.length; i += step) {
    const code = parseInt(hex.slice(i, i + step), 16)
    out += cmap.get(code) ?? ''
  }
  return out
}

function unescapePdfString(str: string): string {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
}

function extractTextFromPdfBuffer(pdfBuffer: Buffer): string {
  const latin1 = pdfBuffer.toString('latin1')
  const inflatedStreams: string[] = []
  let totalInflated = 0
  let idx = 0

  while (idx < latin1.length && totalInflated < MAX_TOTAL_INFLATED_BYTES) {
    const streamStart = latin1.indexOf('stream', idx)
    if (streamStart === -1) break
    const headerStart = Math.max(0, streamStart - 250)
    const header = latin1.slice(headerStart, streamStart)
    const afterKeyword = streamStart + 6
    const dataStart =
      latin1[afterKeyword] === '\r' && latin1[afterKeyword + 1] === '\n'
        ? afterKeyword + 2
        : latin1[afterKeyword] === '\n'
          ? afterKeyword + 1
          : afterKeyword
    const streamEnd = latin1.indexOf('endstream', dataStart)
    if (streamEnd === -1) break

    if (/FlateDecode/i.test(header) && !/\/Subtype\s*\/Image/i.test(header)) {
      const slice = pdfBuffer.subarray(dataStart, streamEnd)
      try {
        const inflated = zlib.inflateSync(slice, { maxOutputLength: MAX_STREAM_INFLATED_BYTES })
        totalInflated += inflated.length
        inflatedStreams.push(inflated.toString('latin1'))
      } catch {
        // Ignora streams não-zlib ou corrompidos
      }
    }
    idx = streamEnd + 9
  }

  const globalCMap = new Map<number, string>()
  for (const s of inflatedStreams) {
    if (s.includes('beginbfchar') || s.includes('beginbfrange')) {
      const cm = parseCMap(s)
      for (const [k, v] of cm) {
        if (!globalCMap.has(k)) globalCMap.set(k, v)
      }
    }
  }

  const chunks: string[] = []
  for (const s of inflatedStreams) {
    if (!s.includes('Tj') && !s.includes('TJ')) continue
    const parts: string[] = []

    for (const m of s.matchAll(/\(([^()]*)\)\s*Tj/g)) {
      parts.push(unescapePdfString(m[1]))
    }

    if (globalCMap.size > 0) {
      let hexBuf = ''
      for (const m of s.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
        hexBuf += decodeHex(m[1], globalCMap)
      }
      if (hexBuf.trim()) parts.push(hexBuf)
    }

    for (const am of s.matchAll(/\[([\s\S]*?)\]\s*TJ/g)) {
      let line = ''
      for (const lm of am[1].matchAll(/\(([^()]*)\)/g)) {
        line += unescapePdfString(lm[1])
      }
      if (globalCMap.size > 0) {
        for (const hm of am[1].matchAll(/<([0-9A-Fa-f]+)>/g)) {
          line += decodeHex(hm[1], globalCMap)
        }
      }
      if (line.trim()) parts.push(line)
    }

    const joined = parts.join(' ').trim()
    if (joined) chunks.push(joined)
  }

  return chunks.join('\n').replace(/[ \t\u00A0]+/g, ' ')
}

export class ParseProposalPdfUseCase {
  async execute(req: ParseProposalPdfUseCaseRequest): Promise<ParseProposalPdfUseCaseResponse> {
    try {
      const storagePath = (req.storagePath || '').trim().replace(/^\/+/, '')
      if (!storagePath || storagePath.includes('..')) {
        console.log(TAG_PRE_CONDITION_ERROR, 'storagePath inválido ou ausente')
        return new ParseProposalPdfUseCaseResponse(
          null,
          new PreconditionError('Informe um storagePath válido do Supabase Storage.')
        )
      }

      const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '')
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      const bucket = process.env.SUPABASE_CONTRACTS_BUCKET || 'contracts'

      if (!supabaseUrl || !serviceKey) {
        return new ParseProposalPdfUseCaseResponse(
          null,
          new PreconditionError(
            'Supabase Storage não configurado (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).'
          )
        )
      }

      const storageRes = await fetch(
        `${supabaseUrl}/storage/v1/object/${bucket}/${storagePath}`,
        {
          headers: {
            Authorization: `Bearer ${serviceKey}`,
            apikey: serviceKey,
          },
        }
      )

      if (!storageRes.ok) {
        return new ParseProposalPdfUseCaseResponse(
          null,
          new PreconditionError(`Não foi possível baixar o PDF do Storage (HTTP ${storageRes.status}).`)
        )
      }

      const pdfBuffer = Buffer.from(await storageRes.arrayBuffer())
      if (pdfBuffer.length === 0) {
        return new ParseProposalPdfUseCaseResponse(
          null,
          new PreconditionError('Arquivo PDF vazio no Storage.')
        )
      }

      if (pdfBuffer.length > MAX_PDF_BYTES) {
        return new ParseProposalPdfUseCaseResponse(
          null,
          new PreconditionError('Arquivo PDF excede o limite máximo de 15 MB.')
        )
      }

      const header = pdfBuffer.subarray(0, 5).toString('ascii')
      if (header !== '%PDF-') {
        return new ParseProposalPdfUseCaseResponse(
          null,
          new PreconditionError('O arquivo no Storage não é um PDF válido (assinatura %PDF- ausente).')
        )
      }

      const text = extractTextFromPdfBuffer(pdfBuffer)
      const pick = (regex: RegExp) => text.match(regex)?.[1]?.trim()

      const proposalNumber = pick(/Proposta\s*n[º°]?\s*:?\s*(\d{5,12})/i)
      const holder =
        pick(/Nome completo\s*([A-ZÀ-ÿ][A-ZÀ-ÿ\s]{4,80}?)(?=Nome da m[ãa]e|CPF|Data)/i) ||
        extractHolderFromFilename(req.fileName)
      const cpf = pick(/CPF[:\s]*(\d{3}\.?\d{3}\.?\d{3}-?\d{2})/i) || pick(/\b(\d{11})\b/)
      const identity = pick(/RG\s*:?\s*(\d{5,12}[0-9Xx]?)/i)
      const dateOfBirth = brDateToIso(pick(/Data de nascimento\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i))
      const rawEmail =
        pick(/E-mail\s*:?\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,3})/i) ||
        pick(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.(?:com|com\.br|net|org|br))/i)
      const email = rawEmail?.replace(/DDD$/i, '').trim()
      const whatsapp = pick(/DDD\s*\+\s*Telefone\s*:?\s*(\(?\d{2}\)?\s*\d{4,5}-?\d{4})/i)
      const zipCode = pick(/CEP\s*:?\s*(\d{5}-?\d{3})/i)
      const UF = pick(/UF\s*:?\s*([A-Z]{2})(?=Endere|Profiss|\s|$)/)
      const address = pick(/Logradouro\s*\)?\s*[-:]?\s*([A-Za-zÀ-ÿ0-9\s.,]+?)(?=CEP|N[úu]mero)/i)
      const numberResident = pick(/N[úu]mero\s*:?\s*(\d{1,6})/i)
      const lead = pick(/Entidade\s*:?\s*([A-ZÀ-ÿ0-9\s]{2,40}?)(?=Matr[íi]cula|E-mail)/i)
      const contractImplementation = brDateToIso(
        pick(/In[ií]cio da vig[êe]ncia[^0-9]*(\d{2}\/\d{2}\/\d{4})/i)
      )
      const contractReadjustment = addOneYearIso(contractImplementation)
      const codOperator = pick(/C[óo]digo ANS\s*:?\s*(\d{3}\.\d{3}\/\d{2}-\d)/i)
      const typeOfContract = /coletiva por ades[ãa]o/i.test(text)
        ? 'Coletivo por Adesão'
        : undefined
      const priceRaw = pick(/Valor total em R\$\s*:?\s*([\d.,]+)/i)
      const contractPrice = priceRaw
        ? Number(priceRaw.replace(/\.(?=\d{3}(?:[,.]|$))/g, '').replace(',', '.')) || undefined
        : undefined

      const dependentsList: ParsedProposalDependent[] = []
      const depSection = text.match(/DEPENDENTES([\s\S]{0,1200})/i)?.[1] || ''
      const depNameMatch = depSection.match(
        /Nome completo\s*([A-ZÀ-ÿ][A-ZÀ-ÿ\s]{4,80}?)(?=Data de nascimento|Sexo|Parentesco|CPF)/i
      )
      const depName = depNameMatch?.[1]?.trim() || ''
      const isLabelPlaceholder = /^(cpf|rg|data|sexo|parentesco|nome|orgao|órgão|expedidor|nascimento)\b/i.test(depName)
      const depBirthDate = brDateToIso(depSection.match(/(\d{2}\/\d{2}\/\d{4})/)?.[1]) || ''
      const depCpf = depSection.match(/(\d{3}\.?\d{3}\.?\d{3}-?\d{2})/)?.[1] || ''
      if (depName && !isLabelPlaceholder && (depBirthDate || depCpf)) {
        dependentsList.push({
          name: depName,
          relationship: 'Dependente',
          birthDate: depBirthDate,
          cpf: depCpf,
          rg: '',
        })
      }

      const structured = {
        documento: {
          numero_proposta: proposalNumber || null,
          tipo: typeOfContract || null,
          inicio_vigencia: contractImplementation || null,
        },
        operadora: {
          registro_ans: codOperator || null,
        },
        entidade_associativa: {
          sigla: lead || null,
        },
        proponente_titular: {
          nome_completo: holder || null,
          cpf: cpf || null,
          rg: { numero: identity || null },
          data_nascimento: dateOfBirth || null,
          contato: {
            email: email || null,
            telefone: whatsapp || null,
          },
          endereco_residencial: {
            logradouro: address || null,
            numero: numberResident || null,
            cep: zipCode || null,
            uf: UF || null,
          },
        },
        dependentes: dependentsList,
      }

      const proposal = {
        ...(proposalNumber ? { proposalNumber } : {}),
        ...(holder ? { holder } : {}),
        ...(cpf ? { cpf } : {}),
        ...(identity ? { identity } : {}),
        ...(dateOfBirth ? { dateOfBirth } : {}),
        ...(email ? { email } : {}),
        ...(whatsapp ? { whatsapp, contact: whatsapp } : {}),
        ...(zipCode ? { zipCode } : {}),
        ...(UF ? { UF } : {}),
        ...(address ? { address } : {}),
        ...(numberResident ? { numberResident } : {}),
        ...(lead ? { lead } : {}),
        ...(codOperator ? { codOperator } : {}),
        ...(typeOfContract ? { typeOfContract } : {}),
        ...(contractImplementation
          ? { contractImplementation, billExpiration: contractImplementation }
          : {}),
        ...(contractReadjustment ? { contractReadjustment } : {}),
        ...(contractPrice ? { contractPrice } : {}),
        dependents: dependentsList.length > 0,
        dependentsList,
      }

      const fieldsDetected = Object.entries(proposal).filter(([k, v]) => {
        if (k === 'dependents' || k === 'dependentsList') return false
        return v !== undefined && v !== '' && v !== 0 && v !== null
      }).length

      return new ParseProposalPdfUseCaseResponse(
        { structured, proposal, fieldsDetected },
        null
      )
    } catch (error: any) {
      console.log(TAG_INTERNAL_SERVER_ERROR, error)
      return new ParseProposalPdfUseCaseResponse(
        null,
        new InternalServerError(error?.message || 'Erro ao processar PDF da proposta.')
      )
    }
  }
}
