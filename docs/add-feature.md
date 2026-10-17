# How to Add a New Feature

## Table of Content

- [Overview](#overview)
- [Steps](#steps)
  - [1. Create a Feature Directory](#1-create-a-feature-directory)
  - [2. Create an Entity Interface](#2-create-an-entity-interface)
  - [3. Register the Entity in RepoRegistry](#3-register-the-entity-in-reporegistry)
  - [4. Create the Service (Business Logic)](#4-create-the-service-business-logic)
  - [5. Create the Controller](#5-create-the-controller)
  - [6. Create the ORM Entity](#6-create-the-orm-entity)
    - [TypeORM](#typeorm)
      - [6.1 Define the TypeORM Entity](#61-define-the-typeorm-entity)
      - [6.2 Register the Entity in OrmModuleFactory](#62-register-the-entity-in-ormmodulefactory)
  - [7. Wire Up the Feature Module](#7-wire-up-the-feature-module)
    - [Prerequisite](#prerequisite)
    - [Create the Feature Module File](#create-the-feature-module-file)
    - [How createModule works](#how-createmodule-works)
  - [8. Use the Feature Layers](#8-use-the-feature-layers)
    - [Inject a Repository into Another Service](#inject-a-repository-into-another-service)
    - [Inject a Service into Another Controller](#inject-a-service-into-another-controller)
    - [Wire the Controller to a Router](#wire-the-controller-to-a-router)
- [Summary](#summary)

## Overview

This guide walks you through the steps required to add a new feature to the application. Each feature follows a layered architecture — interface → service → controller → ORM entity — wired together using the `composer` module factory. The ORM-specific part (step 6) currently documents **TypeORM** only.

## Steps

### 1. Create a Feature Directory

Navigate to `src/features/` and create a new folder named after your feature (e.g., `chapter`).

### 2. Create an Entity Interface

Inside your feature folder, create an interface file (e.g., `chapter.interface.d.ts`). This interface defines the shape of your entity, including its own fields and any relations to other entities.

```ts
export interface IChapter {
  id: string
  slug: string | null
  name: string | null
  number: string
  volume: number | null
  views: number | null
  mangaId: number
  userId: number
  createdAt: Date
  updatedAt: Date
  manga: IManga
  user: IUser
  pages: IPage[]
  bookmarks: IBookmark[]
  favorites: IFavorite[]
}
```

### 3. Register the Entity in `RepoRegistry`

Open `src/core/ports/repoRegistry.ts` and add your entity as a key with its type set to `IBaseRepository<YourInterface>`.

```ts
export interface RepoRegistry {
  Author: IBaseRepository<IAuthor>
  Manga: IBaseRepository<IManga>
  Chapter: IBaseRepository<IChapter> // ← add your entity here
  Page: IBaseRepository<IPage>
  Category: IBaseRepository<ICategory>
  Comictype: IBaseRepository<IComictype>
  Post: IBaseRepository<IPost>
  User: IBaseRepository<IUser>
}
```

This registry is used later by `composer.createModule` to look up the correct repository at runtime. The key (here `Chapter`) is the name you pass to `composer.createModule` in step 7.

### 4. Create the Service (Business Logic)

Create a service file in your feature folder (e.g., `chapter.service.ts`). Extend `BaseService` with your entity interface.

```ts
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IChapter } from './chapter.interface'
import { BaseService } from '../../core/services/base.service'
import { OrmModule } from '../../core/ports/OrmModule'

export class ChapterService extends BaseService<IChapter> {
  constructor(
    protected readonly chapterRepository: IBaseRepository<IChapter>,
    private readonly ormModule: OrmModule
  ) {
    // the fields returned by default: the common ones plus the feature's own
    const selectChapter: SelectConfig<IChapter> = {
      ...commonSelector,
      ...chapterSelector
    }

    super(chapterRepository, selectChapter, 'chapter')
  }
}
```

#### Key points:

- `BaseService` requires a repository instance (always the first constructor parameter), the **default model selection** (the fields returned when a caller gives no `select`) and an entity alias string (e.g., `'chapter'`).
- The default selection is a `SelectConfig` built from `commonSelector` (`id`, `createdAt`, `updatedAt`) and a feature selector such as `chapterSelector` (`slug`, `name`, `number`, `volume`, `views`, `mangaId`, `userId`). See [Default Model Selection](./service-layer.md#default-model-selection).
- `BaseService` takes a single generic type, the entity interface. The filter DTO (e.g., `FindChapterParams`) is not a generic parameter; it is applied on the route with `validateFilterDto`. See [Creating Filter DTOs](./query-params.md#creating-filter-dtos) for details.
- You can override built-in BaseService methods (e.g., `findAll`) or add custom methods as needed.
- Additional dependencies (e.g., `ormModule`) are injected after the repository and used throughout your service logic; they are supplied through `injectIntoService` in step 7. `ormModule.getTransactionManager()` gives access to transactions (see [Transactions](./transaction.md)).

### 5. Create the Controller

Create a controller file (e.g., `chapter.controller.ts`). Extend `BaseController` with your entity interface and service class.

```ts
export class ChapterController extends BaseController<
  IChapter,
  ChapterService
> {
  constructor(chapterService: ChapterService) {
    super(chapterService)
  }
}
```

#### Key points:

- `BaseController` requires a service instance as its first constructor parameter. Always inject your feature's service class.
- You can add extra dependencies (supplied through `injectIntoController` in step 7) and custom handler methods as needed.

### 6. Create the ORM Entity

#### TypeORM

##### 6.1 Define the TypeORM Entity

Create a TypeORM entity class that implements the interface you defined in Step 2. The name passed to `@Entity(...)` is the table name (for example `'chapter'`). Place it in your ORM-specific directory (e.g., `src/adapters/typeorm/entities/`).

```ts
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { IChapter } from '../../../features/chapter/chapter.interface'
// ... other imports

@Entity('chapter')
export class Chapter implements IChapter {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string

  @Column('varchar', { name: 'slug', nullable: true, length: 250 })
  slug: string | null

  @Column('varchar', { name: 'name', nullable: true, length: 250 })
  name: string | null

  @Column('varchar', { name: 'number', length: 250 })
  number: string

  @Column('int', { name: 'volume', nullable: true })
  volume: number | null

  @Column('int', { name: 'views', nullable: true, default: () => "'0'" })
  views: number | null

  @Column('int', { name: 'manga_id', unsigned: true })
  mangaId: number

  @Column('int', { name: 'user_id', unsigned: true, default: () => "'1'" })
  userId: number

  @CreateDateColumn({
    type: 'timestamp',
    name: 'created_at',
    insert: false,
    update: false
  })
  createdAt: Date

  @UpdateDateColumn({
    type: 'timestamp',
    name: 'updated_at',
    insert: false,
    update: false
  })
  updatedAt: Date

  @ManyToOne(() => Manga, (manga) => manga.chapters, {
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'manga_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_chapter_manga'
    }
  ])
  manga: Manga

  @ManyToOne(() => User, (user) => user.chapters, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'user_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_chapter_users'
    }
  ])
  user: User

  @OneToMany(() => Page, (page) => page.chapter, { cascade: true })
  pages: Page[]

  @OneToMany(() => Bookmark, (bookmarks) => bookmarks.chapter)
  bookmarks: Bookmark[]

  @OneToMany(() => Favorite, (favorite) => favorite.chapter)
  favorites: Favorite[]
}
```

##### 6.2 Register the Entity in `OrmModuleFactory`

Open `src/core/factory/ormModuleFactory.ts` and add your TypeORM entity to the `initializeRepoRegistry` call. This ensures the entity is registered in the repository registry at startup. The `case 'TypeORM'` branch creates the `ormModule` and the `composer`, so this is where TypeORM entities are made available to `composer.createModule`.

```ts
case 'TypeORM': {
  const ormModule = TypeOrmModule.create(environment)
  const composer = new TypeOrmComposer()

  composer.initializeRepoRegistry([
    Author, Category, Chapter, Comictype,  // ← add Chapter here
    Manga, Page, Post, User
  ])

  return { ormModule, composer }
}
```

### 7. Wire Up the Feature Module

#### Prerequisite

Ensure `composer` and `ormModule` are instantiated in `src/config/ormModule.ts`:

```ts src/config/ormModule.ts
import { OrmModuleFactory } from '../core/factory/ormModuleFactory'
import { Config } from './config'
import { EnvironmentNames } from '../core/ports/environmentNames'

const environment = Config.getInstance().nodeEnv as EnvironmentNames

export const { ormModule, composer } = OrmModuleFactory.getModule(
  'TypeORM',
  environment
)
```

`OrmModuleFactory.getModule` selects the ORM (here `'TypeORM'`) and returns both the `ormModule` and the `composer` used by every feature module.

#### Create the Feature Module File

Create a module file in your feature folder (e.g., `chapter.module.ts`) to instantiate and export your repository, service, and controller:

```ts
import { composer, ormModule } from '../../config/ormModule'
import { ChapterController } from './chapter.controller'
import { ChapterService } from './chapter.service'

const {
  repository: chapterRepository,
  service: chapterService,
  controller: chapterController
} = composer.createModule('Chapter', ChapterService, ChapterController, {
  injectIntoService: [ormModule]
})

export { chapterService, chapterController, chapterRepository }
```

#### How `createModule` works:

`composer.createModule(...)` returns `{ repository, service, controller }`, built in this order:

1. The first argument (`'Chapter'`) maps to a key in `RepoRegistry`, retrieving the correct repository.
2. That repository is injected as the first argument into your `Service` class.
3. Any additional entries in `injectIntoService` are injected as the remaining service constructor arguments.
4. The resulting service instance is injected as the first argument into your `Controller` class.
5. Any additional entries in `injectIntoController` are injected as the remaining controller constructor arguments.

> **Note:** Always pass classes — not instances — to `createModule`. Instantiation is handled internally.

### 8. Use the Feature Layers

Once your module is set up, its exported instances can be consumed by other parts of the application.

#### Inject a Repository into Another Service

```ts
import { composer } from '../../config/ormModule'
import { mangaRepository } from '../manga/manga.module'
import { ComictypeController } from './comictype.controller'
import { ComictypeService } from './comictype.service'

const { service: comictypeService, controller: comictypeController } =
  composer.createModule('Comictype', ComictypeService, ComictypeController, {
    injectIntoService: [mangaRepository]
  })

export { comictypeService, comictypeController }
```

#### Inject a Service into Another Controller

A service created with `composer.createService` can be injected into another feature's controller through `injectIntoController`.

```ts
import { composer, ormModule } from '../../config/ormModule'
import { CommentController } from './comment.controller'
import { CommentService } from './comment.service'
import { CommentImageService } from './commentImage.service'

const { service: commentImageService } = composer.createService(
  'CommentImage',
  CommentImageService
)

const { service: commentService, controller: commentController } =
  composer.createModule('Comment', CommentService, CommentController, {
    injectIntoService: [ormModule],
    injectIntoController: [commentImageService]
  })

export { commentService, commentController }
```

> `composer.createService` works like `createModule` but only returns `repository` and `service`. Use it for features that don't need a controller layer.

#### Wire the Controller to a Router

Besides `FindChapterParams` and `SortChapterParams` (the sort DTO that whitelists `sortBy`, see [Query Parameters](./query-params.md#creating-a-sort-dto)), the router uses `CreateChapterDto` and `UpdateChapterDto` (keep the DTOs in the feature's `dto/` folder), `validRequiredParams()` (or `validRequiredParams(SomeParamsDto)` when the route has several params), and `permissionController.restrictTo('...')` for permissions (placed right after `authProtect`, before any other middleware). The list route needs `validateFilterDto` (pass a `transform` as the second argument to add range filters, see [Range Filters](./query-params.md#range-filters-buildwhere-and-addrange)), `applyPagination` and `applySortingParams(...)` because `findAll` reads their results from `res.locals`. A route that creates a row owned by the user uses `createAsOwner` instead of `create`, and a route that changes a row owned by a user adds the ownership middleware after the validation (see [Ownership Checks](./controller-layer.md#ownership-checks)). `applyPagination` rejects a `page` below 1 and a `limit` outside 1 to 100 with a `400`. Add `applyCache` to a public GET route to read through the cache (see [Caching](./cache.md)).

```ts
import express from 'express'
import { chapterController } from './chapter.module'
import { authController } from '../user/auth/auth.module'
// other imports

const router = express.Router()

router
  .route('/')
  .get(
    validateFilterDto(FindChapterParams),
    applyPagination(),
    applySortingParams(SortChapterParams),
    applyCache, // optional: read through the cache (import it from middlewares/applyCache)
    chapterController.findAll
  )
  .post(
    authController.authProtect,
    permissionController.restrictTo('add_chapter'),
    validateBodyDto(CreateChapterDto),
    chapterController.create
  )

router
  .route('/:id')
  .get(
    validRequiredParams(),
    chapterController.includeRelations({ pages: true }),
    applyCache, // optional: read through the cache (import it from middlewares/applyCache)
    chapterController.findOneById
  )
  .patch(
    authController.authProtect,
    permissionController.restrictTo('edit_chapter'),
    validRequiredParams(),
    validateBodyDto(UpdateChapterDto),
    chapterController.update
  )
  .delete(
    authController.authProtect,
    permissionController.restrictTo('delete_chapter'),
    validRequiredParams(),
    chapterController.delete
  )
```

**Validating ids.** A body or route-param DTO validates every id with `@IsUUID()`, so a malformed id is answered with a `400` instead of reaching the database. `validRequiredParams()` without arguments validates a single `:id` param; pass a DTO class when a route has several params:

```ts
export class RequiredAuthorManga {
  @Expose()
  @IsUUID()
  @IsNotEmpty()
  authorId: string

  @Expose()
  @IsEnum(AuthorMangaType)
  type: string
}

router.get(
  '/:authorId/type/:type/manga',
  validRequiredParams(RequiredAuthorManga),
  applyPagination,
  applySortingParams(SortAuthorParams),
  applyCache,
  authorController.findAuthorManga
)
```

The same applies to ids in a request body (for example `mangaId` in `LinkAuthorMangaDto`). Filter DTOs follow the same rule: ids are `@IsUUID()` too, because filters no longer accept operator prefixes (see [Query Parameters](./query-params.md#dto-creation-guidelines)).

## Summary

| Step | What you do                                      |
| ---- | ------------------------------------------------ |
| 1    | Create feature directory                         |
| 2    | Define entity interface                          |
| 3    | Register entity in `RepoRegistry`                |
| 4    | Create service with business logic               |
| 5    | Create controller                                |
| 6    | Define ORM-specific entity & register in factory |
| 7    | Wire up module with `createModule`               |
| 8    | Consume repository, service, and controller      |
