import { UserAssociation } from "../../../domain/association/association"
import { UserEntity } from "../entity/user.entity"

function toUserEntity(m: UserEntity): UserAssociation {
  return new UserAssociation(
    m.userID,
    m.name,
    m.email,
    m.passwordHash,
    m.role,
    m.isActive,
    m.createdAt,
    m.updatedAt,
    m.supervisorID ?? null
  )
}

function toUserModel(e: UserAssociation): UserEntity {
  return new UserEntity(
    e.userID,
    e.name,
    e.email,
    e.passwordHash,
    e.role,
    e.isActive,
    e.createdAt,
    e.updatedAt,
    e.supervisorID ?? null
  )
}

export { toUserEntity, toUserModel }
