import { AuthService } from '../../features/user/auth/auth.service'
import { Password } from '../../features/user/auth/utils/Password'
import { Token } from '../../features/user/auth/utils/Token'
import { GoogleOAuthProvider } from '../../features/user/oauth/providers/googleOAuthProvider'
import { XOAuthProvider } from '../../features/user/oauth/providers/xOAuthProvider'
import { UserController } from '../../features/user/user.controller'
import { IUser } from '../../features/user/user.interface'
import { UserService } from '../../features/user/user.service'
import { BaseController } from '../controllers/base.controller'
import { IUserComposer, UserComposer } from '../factory/userComposer'
import { BaseService } from '../services/base.service'
import { IBaseRepository } from './BaseRepository'
import { ObjectLiteral } from './Objectliteral'
import { RepoRegistry } from './RepoRegistry'

export interface LayerComposer {
  createModule<
    T extends ObjectLiteral,
    S extends BaseService<T>,
    C extends BaseController<T, S>
  >(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: IBaseRepository<T>, ...deps: any[]) => S,
    ControllerClass: new (service: S, ...deps: any[]) => C,
    options?: {
      injectIntoService?: any[]
      injectIntoController?: any[]
    }
  ): {
    repository: IBaseRepository<T>
    service: S
    controller: C
  }

  createService<T extends ObjectLiteral, S extends BaseService<T>>(
    entityName: keyof RepoRegistry,
    ServiceClass: new (repo: IBaseRepository<T>, ...deps: any[]) => S,
    options?: {
      injectIntoService?: any[]
    }
  ): S

  createUserComposer(password: Password, token: Token): IUserComposer

  getRepository<T>(key: keyof RepoRegistry): IBaseRepository<T>
}
