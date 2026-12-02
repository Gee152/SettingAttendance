import { AppDataSource } from "../../data-source"
import { PermissionEntity } from "./entity/permission.entity"
import { UserEntity } from "./entity/user.entity"
import { UserRole, normalizeUserRole } from "../../domain/association/association"
import { v4 as uuidv4 } from "uuid"

const DEFAULT_MODULES = [
  "dashboard",
  "kanban",
  "proposals",
  "contacts",
  "messages",
  "campaigns",
  "settings"
]

export function getDefaultPermissionFlagsForRole(
  module: string,
  role?: string | null
): { canRead: boolean; canWrite: boolean; canDelete: boolean } {
  const normalized = normalizeUserRole(role)

  if (normalized === UserRole.ROOT || normalized === UserRole.GERENTE) {
    return { canRead: true, canWrite: true, canDelete: true }
  }

  if (normalized === UserRole.SUPERVISOR) {
    const canManageTeam = ["dashboard", "kanban", "proposals", "contacts", "messages", "campaigns"].includes(module)
    return {
      canRead: canManageTeam,
      canWrite: canManageTeam,
      canDelete: false
    }
  }

  // VENDEDOR: acesso somente ao Kanban (cards, novos leads e prospectos)
  const isKanban = module === "kanban"
  return {
    canRead: isKanban,
    canWrite: isKanban,
    canDelete: false
  }
}

export async function getPermissionsByUser(userID: string, explicitRole?: string | null): Promise<PermissionEntity[]> {
  const repo = AppDataSource.getRepository(PermissionEntity)
  let permissions = await repo.findBy({ userID })

  if (!permissions || permissions.length === 0) {
    let roleToUse = explicitRole ?? null
    if (!roleToUse) {
      const userRepo = AppDataSource.getRepository(UserEntity)
      const user = await userRepo.findOneBy({ userID })
      roleToUse = user?.role ?? UserRole.VENDEDOR
    }

    permissions = []
    for (const mod of DEFAULT_MODULES) {
      const flags = getDefaultPermissionFlagsForRole(mod, roleToUse)
      const p = repo.create({
        permissionID: uuidv4(),
        userID,
        module: mod,
        canRead: flags.canRead,
        canWrite: flags.canWrite,
        canDelete: flags.canDelete
      })
      await repo.save(p)
      permissions.push(p)
    }
  }

  return permissions
}

export async function updatePermissionsByUser(
  targetUserID: string,
  newPermissions: { module: string; canRead: boolean; canWrite: boolean; canDelete: boolean }[]
): Promise<PermissionEntity[]> {
  const repo = AppDataSource.getRepository(PermissionEntity)

  for (const item of newPermissions) {
    let existing = await repo.findOneBy({ userID: targetUserID, module: item.module })
    if (existing) {
      existing.canRead = item.canRead
      existing.canWrite = item.canWrite
      existing.canDelete = item.canDelete
      await repo.save(existing)
    } else {
      const p = repo.create({
        permissionID: uuidv4(),
        userID: targetUserID,
        module: item.module,
        canRead: item.canRead,
        canWrite: item.canWrite,
        canDelete: item.canDelete
      })
      await repo.save(p)
    }
  }

  return await repo.findBy({ userID: targetUserID })
}
