# Application infrasctructure:

## Overview

To implement the Dependency Inversion Principle (the fifth SOLID principle), we've designed an architecture that ensures reliability and adaptability at the core of our application.

The fundamental goal is to prevent our application from being tightly coupled to a single ORM module. Instead, we've built an infrastructure that makes the backend adaptable to different ORM technologies without compromising the application's core logic.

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
    A[HTTP Request] --> B[Routes]
    B --> |Maps endpoints| C[Controllers]
    C --> |Handles HTTP<br/>Validates input| D[Services]
    D --> |Business logic<br/>Orchestrates| E[Repositories]
    E --> |Data access layer| F[ORM]
    F --> G[(Database)]
```

# Layered Architecture

```mermaid
graph TD
    A[Core Business<br/>Logic] |depends on abstractions| --> B[ORM Ports<br/>(Contracts/Interfaces)]
    B --> |implemented by| C[ORM Adapters | <ul><li>TypeORM</li><li>Prisma</li><li>Drizzle</li></ul>]
```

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

## Layer Responsibilities

### 1. Repository Layer (Data Access)

The repository layer isolates data persistence logic from the rest of the application.

```ts
export class TypeOrmRepositoryAdapter<TEntity extends ObjectLiteral>
  implements IBaseRepository<TEntity> {
  //  implement contract signatures
}
```

### 2. Service Layer (Business Logic)

The service layer contains all business rules and use cases.

```ts
export class MangaService extends BaseService<IManga, FindMangaParams> {
  constructor(protected readonly mangaRepository: IBaseRepository<IManga>) {
    super(mangaRepository, 'manga')
  }

  // Apply polymorphism by overriding parent methods or adding class-specific methods.
}
```

### 3. Controller Layer (HTTP Handling)

The controller layer handles HTTP requests and responses.

```ts
export class MangaController extends BaseController<
  IManga,
  MangaService,
  FindMangaParams
> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  // Apply polymorphism by overriding parent methods or adding class-specific methods.
}
```

### 4. Route Layer (Endpoint Mapping)

The route layer maps HTTP endpoints to controller methods.

```ts
const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationAndSortation, mangaController.findAll)
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_manga'),
    validateBodyDto(CreateMangaDto),
    mangaController.creat
  )

// more routes

export default router
```
