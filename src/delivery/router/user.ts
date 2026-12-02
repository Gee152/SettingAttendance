import { Router } from 'express'
import { CheckEmailExistsUserController, CreateUserRegisterController, DeleteUserController, LoginUserController, UpdateUserController } from '../controller/user'
import { GetPermissionsController, UpdatePermissionsController, ListUsersController } from '../controller/permission'
import { requireAuth, requireRoles } from '../middleware/authMiddleware'
import { UserRole } from '../../domain/association/association'

class userRouter {
  private router: Router

  constructor() {
    this.router = Router()

    this.router.post('/register', new CreateUserRegisterController().createUser)
    this.router.post('/login', new LoginUserController().loginUser)
    this.router.post('/updateUser', requireAuth, new UpdateUserController().updateUser)
    this.router.post('/deleteUser', requireAuth, requireRoles(UserRole.GERENTE, UserRole.ROOT), new DeleteUserController().deleteUser)
    this.router.post('/checkEmailExists', new CheckEmailExistsUserController().checkEmailExistsUser)
    this.router.post('/getPermissions', requireAuth, new GetPermissionsController().getPermissions)
    this.router.post('/updatePermissions', requireAuth, requireRoles(UserRole.GERENTE, UserRole.ROOT), new UpdatePermissionsController().updatePermissions)
    this.router.post('/listUsers', requireAuth, new ListUsersController().listUsers)
  }

  getRouter(): Router {
    return this.router
  }
}

export {
  userRouter
}