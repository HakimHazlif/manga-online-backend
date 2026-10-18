# Application Infrastructure

## Overview

To implement the Dependency Inversion Principle (the fifth SOLID principle), we've designed an architecture that ensures reliability and adaptability at the core of our application.

The fundamental goal is to prevent our application from being tightly coupled to a single ORM module. Instead, we've built an infrastructure that makes the backend adaptable to different ORM technologies without compromising the application's core logic.

The project currently provides adapters for **TypeORM** and **Prisma**, and both can live side by side in the same codebase. Business code depends only on ORM-agnostic contracts (such as `IBaseRepository` and `FindOptions`), and each ORM adapter translates those contracts into ORM-specific calls.

## Design Philosophy

We're not aiming for unnecessary complexity. Our focus is on:

| Principle       | Description                                                 |
| --------------- | ----------------------------------------------------------- |
| Reliability     | Consistent behavior regardless of the underlying ORM        |
| Maintainability | Easy to update, fix, and enhance without widespread changes |
| Efficiency      | Minimal performance overhead from the abstraction layer     |
| Stability       | Changes to the ORM shouldn't destabilize the application    |

## Architecture Overview

```mermaid
graph TD
    A[Core Business Logic] -->|depends on| B[ORM Ports]
    B -->|implemented by| C[ORM Adapters]

    C --> C1[TypeORM]
    C --> C2[Prisma]
    C --> C3[Drizzle]
```

Drizzle is shown only to illustrate that any additional ORM can be supported by implementing the same ports.

The pieces fit together as follows:

| Element            | Location                                 | Role                                                                                                 |
| ------------------ | ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| ORM ports          | `src/core/ports/`                        | Contracts the core depends on (`IBaseRepository`, `OrmModule`, `TransactionManager`, `RepoRegistry`) |
| ORM adapters       | `src/adapters/<orm>/`                    | Per-ORM implementations such as `TypeOrmRepositoryAdapter` and `PrismaRepositoryAdapter`             |
| `OrmModuleFactory` | `src/core/factory/ormModuleFactory.ts`   | Selects the ORM and returns `{ ormModule, composer }`                                                |
| `composer`         | exported from `src/config/ormModule.ts`  | Builds each feature's repository → service → controller chain (`composer.createModule`)              |
| Cache              | `src/core/cache/`, `src/adapters/redis/` | A `CacheStore` port with a Redis adapter; `BaseService` caches its reads (see [Caching](./cache.md)) |

See [How to Add a New Feature](./add-feature.md) for how a feature is wired together.

# Layered Architecture

## Overview

Our application follows a clean layered architecture designed to isolate the request lifecycle into distinct, focused layers. Each layer has a single responsibility, making the codebase more maintainable, testable, and scalable.

## Request Lifecycle

```mermaid
graph TD
    A[HTTP Request] --> B[Routes]
    B --> |Maps endpoints| C[Controllers]
    C --> |Handles HTTP<br/>Validates input| D[Services]
    D --> |Business logic<br/>Orchestrates| E[Repositories]
    E --> |Data access layer| F[ORM]
    F --> G[(Database)]
```

Each hop in the lifecycle has one job:

| Layer          | What it does                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes         | Map endpoints to controller methods and attach middleware in order (authentication, permissions, DTO validation, filter/pagination parsing) |
| Controllers    | Read the request (params, body, `res.locals`), call the service, and format the response                                                    |
| Services       | Apply business rules and build the query (`FindOptions`, usually through `FindOptionsBuilder`)                                              |
| Repositories   | Implement `IBaseRepository` through an ORM adapter                                                                                          |
| ORM / Database | Execute the query                                                                                                                           |

Input validation is done by route middleware (`validateBodyDto`, `validateFilterDto`) before the controller handler runs.

## Layer Responsibilities

### 1. Repository Layer (Data Access)

The repository layer isolates data persistence logic from the rest of the application.

It is defined by the `IBaseRepository<TEntity>` contract and implemented once per ORM by an adapter (for example `TypeOrmRepositoryAdapter`). Services depend on the contract, never on a concrete ORM. See [Repository Layer](./repository-layer.md).

```ts
export class TypeOrmRepositoryAdapter<
  TEntity extends LiteralObject
> implements IBaseRepository<TEntity> {
  //  implement contract signatures
}
```

### 2. Service Layer (Business Logic)

The service layer contains all business rules and use cases.

Services extend `BaseService`, which provides default CRUD behavior on top of an `IBaseRepository` and uses `FindOptionsBuilder` to describe queries. The repository is the first constructor argument; `super` receives the repository, the default model selection and the table name. See [Service Layer](./service-layer.md).

```ts
export class MangaService extends BaseService<IManga> {
  constructor(protected readonly mangaRepository: IBaseRepository<IManga>) {
    super(mangaRepository, { ...commonSelector, ...mangaSelector }, 'manga')
  }

  // Apply polymorphism by overriding parent methods or adding class-specific methods.
}
```

### 3. Controller Layer (HTTP Handling)

The controller layer handles HTTP requests and responses.

Controllers extend `BaseController`, which provides ready-made handlers (`findAll`, `findOneById`, `findOneBySlug`, `create`, `createAsOwner`, `update`, `delete`) and the `includeRelations` middleware. A route opts in to caching with the standalone `applyCache` middleware. The service is the first constructor argument. See [Controller Layer](./controller-layer.md).

```ts
export class MangaController extends BaseController<IManga, MangaService> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  // Apply polymorphism by overriding parent methods or adding class-specific methods.
}
```

### 4. Route Layer (Endpoint Mapping)

The route layer maps HTTP endpoints to controller methods.

Routes also declare the middleware chain of each endpoint, in execution order: authentication and permission checks, DTO validation, filter and pagination parsing, and finally the controller handler.

```ts
const router = express.Router()

router
  .route('/')
  .get(
    validateFilterDto(FindMangaParams),
    applyPagination,
    applySortingParams(mangaSortingParams),
    mangaController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_manga'),
    validateBodyDto(CreateMangaDto),
    mangaController.create
  )

// more routes

export default router
```
