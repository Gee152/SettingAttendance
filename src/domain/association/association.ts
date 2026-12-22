class CampaignAssociation {
  public campaignID: string
  public userName: string
  public messages: string
  public scheduledAt: Date
  public status: string
  public createdAt: Date
  public updatedAt: Date

  constructor(campaignID: string, userName: string, messages: string,
    scheduledAt: Date, status: string, createdAt: Date, updatedAt: Date) {
    this.campaignID = campaignID
    this.userName = userName
    this.messages = messages
    this.scheduledAt = scheduledAt
    this.status = status
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }
}

class ContactAssociation {
  public contactID: string
  public userID: string
  public phoneNumber: string | null
  public name: string
  public tags: string[] | null
  public createdAt: Date
  public updatedAt: Date

  constructor(
    contactID: string,
    userID: string,
    phoneNumber: string | null,
    name: string,
    tags: string[] | null,
    createdAt: Date,
    updatedAt: Date
  ) {
    this.contactID = contactID
    this.userID = userID
    this.phoneNumber = phoneNumber
    this.name = name
    this.tags = tags
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }
}

class MessageAssociation {
  public messageID: string | null
  public content: string
  public status: string
  public createdAt: Date
  public updatedAt: Date
  constructor(
    messageID: string | null,
    content: string,
    status: string,
    createdAt: Date,
    updatedAt: Date
  ) {
    this.messageID = messageID
    this.content = content
    this.status = status
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }
}

export enum UserRole {
  VENDEDOR = 'VENDEDOR',
  SUPERVISOR = 'SUPERVISOR',
  GERENTE = 'GERENTE',
  ROOT = 'ROOT',
}

export function normalizeUserRole(role?: string | null): UserRole {
  const val = String(role || '').trim().toUpperCase()
  if (val === '1' || val === 'ROOT' || val === 'ADMIN') return UserRole.ROOT
  if (val === 'GERENTE' || val === 'MANAGER') return UserRole.GERENTE
  if (val === 'SUPERVISOR') return UserRole.SUPERVISOR
  return UserRole.VENDEDOR
}

class UserAssociation {
  public userID: string | null
  public name: string
  public email: string
  public passwordHash: string
  public role: string
  public supervisorID: string | null
  public isActive: boolean
  public createdAt: Date
  public updatedAt: Date

  constructor(
    userID: string | null,
    name: string,
    email: string,
    passwordHash: string,
    role: string,
    isActive: boolean,
    createdAt: Date,
    updatedAt: Date,
    supervisorID: string | null = null
  ) {
    this.userID = userID
    this.name = name
    this.email = email
    this.passwordHash = passwordHash
    this.role = role
    this.supervisorID = supervisorID
    this.isActive = isActive
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }
}

class GetLoginUserAssociation {
  public email: string
  public passwordHash: string

  constructor(email: string, passwordHash: string) {
    this.email = email,
    this.passwordHash = passwordHash
  }
}

export {
  CampaignAssociation, ContactAssociation, MessageAssociation, UserAssociation, GetLoginUserAssociation
}