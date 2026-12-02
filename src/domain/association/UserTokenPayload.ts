export class UserTokenPayload {
  userID: string | null
  name: string
  email: string
  role: string
  supervisorID: string | null

  constructor(
    userID: string | null,
    name: string,
    email: string,
    role: string = 'VENDEDOR',
    supervisorID: string | null = null
  ) {
    this.userID = userID
    this.name = name
    this.email = email
    this.role = role
    this.supervisorID = supervisorID
  }
}
