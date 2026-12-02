import { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import { UserRole, normalizeUserRole } from "../../domain/association/association"
import { getUser, listUser } from "../../infra/database/user"
import { getJwtSecret } from "../../config/env"

export interface AuthenticatedUserContext {
  userID: string
  name: string
  email: string
  role: UserRole
  supervisorID: string | null
  supervisorName: string | null
  teamBrokerNames: string[]
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUserContext
    }
  }
}

export async function resolveAuthContextFromToken(token: string): Promise<AuthenticatedUserContext> {
  const decoded = jwt.verify(token, getJwtSecret()) as {
    userID?: string
    name?: string
    email?: string
    role?: string
    supervisorID?: string | null
  }

  if (!decoded || !decoded.userID) {
    throw new Error("Token sem identificador de usuário válido")
  }

  // Always check live user state in database for current role and hierarchy
  const dbUser = await getUser(decoded.userID).catch(() => null)
  const effectiveName = dbUser?.name || decoded.name || ""
  const effectiveEmail = dbUser?.email || decoded.email || ""
  const effectiveRole = normalizeUserRole(dbUser?.role ?? decoded.role)
  const effectiveSupervisorID = dbUser ? dbUser.supervisorID : (decoded.supervisorID ?? null)

  let supervisorName: string | null = null
  let teamBrokerNames: string[] = [effectiveName]

  if (effectiveRole === UserRole.SUPERVISOR || effectiveSupervisorID) {
    const allUsers = await listUser().catch(() => [])
    if (effectiveSupervisorID) {
      const sup = allUsers.find((u) => u.userID === effectiveSupervisorID)
      supervisorName = sup?.name || null
    }
    if (effectiveRole === UserRole.SUPERVISOR) {
      const subordinates = allUsers
        .filter((u) => u.supervisorID === decoded.userID)
        .map((u) => u.name)
      teamBrokerNames = Array.from(new Set([effectiveName, ...subordinates].filter(Boolean)))
    }
  }

  return {
    userID: decoded.userID,
    name: effectiveName,
    email: effectiveEmail,
    role: effectiveRole,
    supervisorID: effectiveSupervisorID ?? null,
    supervisorName,
    teamBrokerNames,
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization || ""
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : ""

  if (!token) {
    res.status(401).json({
      error: { message: "Token de autenticação não fornecido", code: 401 },
    })
    return
  }

  try {
    req.authUser = await resolveAuthContextFromToken(token)
    next()
  } catch (err: any) {
    res.status(401).json({
      error: { message: "Token inválido ou expirado", code: 401 },
    })
  }
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({
        error: { message: "Autenticação necessária", code: 401 },
      })
      return
    }

    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({
        error: {
          message: `Acesso negado: perfil ${req.authUser.role} não autorizado para esta operação.`,
          code: 403,
        },
      })
      return
    }

    next()
  }
}

