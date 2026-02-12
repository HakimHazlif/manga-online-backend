# Production Build:

1. In `package.json`, specify main file where the server will start

```json package.json
{
  "name": "backend",
  "version": "1.0.0",
  "description": "",
  "main": "dist/server.ts"
  /* ... other properties */
}
```

- The main file should point to the compiled JavaScript output (usually in `dist/`), not the TypeScript source.

2. Ensure there a `"start": "node server",` and `"build": "tsc"` scripts in `package.json`

```json
{
  "name": "backend",
  "version": "1.0.0",
  "description": "",
  "main": "src/server.ts",
  "scripts": {
    "build": "tsc",
    "start": "node dist/server.js" /* start compiled JS */,
    "dev": "nodemon src/server.ts" /* development with TS */,
    "start:prod": "cross-env NODE_ENV=production nodemon src/server.ts"
    /* ... other scripts */
  }
  /* ... rest properties */
}
```

3. In terminal, compile `TypeScript` to `JavaScript`

```bash
npm run build
```

- This will generate the `dist/` folder containing `JavaScript` files.

5.  To run the server:

```bash
npm start
```

Also, you could run `development` environment:

```bash
npm run dev
```

Or `production` environment:

```bash
npm run start:prod
```

# Set Environment Variables:

1. Create `.env` file in root directory
2. Set your own env variables

```.env
NODE_ENV=your_env_mode
PORT=your_port

MYSQL_HOST=your_mysql_host
MYSQL_PORT=your_mysql_port
MYSQL_USER=your_mysql_username
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=your_mysql_database

JWT_ACCESS_SECRET=your_access_secret
JWT_ACCESS_EXPIRATION=your_access_expiration
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRATION=your_refresh_expiration

EMAIL_FROM=your_email_address

// SMTP providers
// development mode
EMAIL_HOST=your_stmp_host
EMAIL_PORT=your_stmp_port
EMAIL_USERNAME=your_stmp_username
EMAIL_PASSWORD=your_stmp_password

// production mode
BREVO_HOST=your_stmp_host
BREVO_PORT=your_stmp_port
BREVO_USERNAME=your_stmp_username
BREVO_PASSWORD=your_stmp_password
```

- It's important to set your `JWT_ACCESS_EXPIRATION` and `JWT_REFRESH_EXPIRATION` as numric values, because they are parsed using `parseInt`. In some point, we append the units: minutes for `JWT_ACCESS_EXPIRATION` and days for `JWT_REFRESH_EXPIRATION`. So, for example, if you set **15** , it will interpreted as `15m` and `15d` respectively

3. Add .`env` to .`gitignore` before committing (skip in production)

```.gitignore
node_modules/
.env*
*.log
```

4. Commit to Git (skip in production)
5. Each time you change your environment variables, you need to restart the application

For development

```bash
npm run dev
```

For production

```bash
npm run start:prod
```

# ORM handling:

To decouple this application's architecture from direct dependency on a specific ORM or low-level database module, we have created a set of intermediaries that allow us to navigate seamlessly between different ORM implementations. This approach makes our application more **reliable**, **maintainable**, and **extensible**.

Therefore, we take responsibility for explaining how to implement and extend these intermediaries, along with some best-practice recommendations.

## Create an ORM-Specific directory

1. **Name the directory after your current ORM module**:
   - Inside the `adapters` directory, create a new folder named after the ORM you are using.

   - This folder will contain all classes and interfaces that **implement or extend the ORM's entities** and repositories.

## Create Your ORM-Specific Entity Classes

- The application defines a set of entity signatures:  
  `IManga`, `IChapter`, `IPage`, `ICategory`, `ICategoryManga`, `IAuthor`, `IComictype`, `IPost`, `IStatus`, `IUser`, `IBookmarks`, `IFavorite`, `IRating`, `IComment`, `ICommentImage`, `IReaction`, `IPermission`, `IPermissionRole`, `IRole`.

- Inside the `adapters/[ORM name]` directory, create a new folder called `entities`.

- For each entity signature, create an ORM-specific class that **implements or maps to the corresponding interface**.  
  These classes will define the ORM-specific structure, relationships, and metadata needed for the repository layer.

### Example

```ts
import { IAuthor } from '../../../features/author/author.interface'
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm'

@Entity('author', { schema: 'manga_online' })
export class Author implements IAuthor {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'name', length: 255 })
  name: string

  // Define additional properties and relationships here
}
```

## Implement `IBaseRepository`:

1. **Create a configuration interface that extends `RepositoryConfig`:**

```ts
export interface TypeOrmConfig<TEntity> extends RepositoryConfig {
  findManyOptions: FindManyOptions<TEntity>
  findOneOptions: FindOneOptions<TEntity>
  whereOptions: FindOptionsWhere<TEntity>
  deleteResult: DeleteResult
  updateResult: UpdateResult
  deepPartial: DeepPartial<TEntity>
  objectId: ObjectId
  findOptionsSelect: FindOptionsSelect<TEntity>
}
```

2. **Create an adapter for your current ORM repository that implements `IBaseRepository`:**

- Pass the generic entity type (`TEntity`) and the configuration interface you just extended from `RepositoryConfig`.

```ts
export class RepositoryAdapter<TEntity extends ObjectLiteral>
  implements IBaseRepository<TEntity, TypeOrmConfig<TEntity>> {
  // implement the IBaseRepository methods
}
```

3. **Translate method arguments to your ORM-specific types:**

Many repository methods require `FindOptions`, `WhereCondition`, or `Partial<TEntity>`. To handle this cleanly, create a **Translator** class whose sole responsibility is to convert generic inputs into ORM-specific query options, including:

- `where` conditions
- `select` fields
- `relations`
- `order`
- `take` & `skip` (pagination)

See the next subsection **How to Generate a Translator** for implementation details and examples.

## How to Generate a Translator

The **Translator** is a critical class responsible for converting the generic `FindOptions` type into ORM-specific query options.  
`FindOptions` is the input type used by abstract service methods such as `find`, `findOne`, and `findOneBy`.

The **Translator** is intended to be used within your **ORM-specific Repository Adapter**, where it acts as the translation layer between the domain-level abstractions and the underlying ORM implementation.

Your responsibility is to map the generic `FindOptions` properties to ORM-specific query options, including:

- `where`
- `select`
- `relations`
- `order`
- `take`
- `skip`

To achieve this, follow the recommendations below.

### 1. Create a Translator Class

```ts
export class TypeOrmOptionsTranslator {}
```

### 2. Define Static Translation Methods:

Generate the following static methods inside the Translator:

- `translateToFindMany`
  Takes `options: FindOptions` and returns ORM-specific find-many options.

- `translateToFindOne`
  Takes `options: FindOptions` and returns ORM-specific find-one options.

- `translateToFindOptionsWhere`
  Takes `options: WhereCondition | WhereCondition[]` and converts them to ORM-specific where clauses.

- `translateForDeepPartial`
  Takes `data: Partial<T> | Partial<T>[]` and converts it to the ORM’s supported deep-partial format.

- You may add additional helper or utility methods as needed to support your translation logic.

### 3. Create an `OperatorConverter`:

Some query operators (such as NOT, IS NULL, and other SQL operators) are ORM-specific. To handle this cleanly, the Translator should depend on an `OperatorConverter`.

1. Create an `OperatorConverter` class that implements `IOperatorConverter`.

2. For each supported operator, return the corresponding ORM-specific operator implementation.

This design keeps operator logic isolated and allows the Translator to remain extensible and ORM-agnostic.

## Implement the Repository Adapter

`IBaseRepository` acts as an intermediary that decouples the application’s architectural layers from the underlying ORM or low-level data access module.

1. Create an ORM-specific repository adapter that implements `IBaseRepository`.

2. Pass the entity type to the constructor in order to obtain the corresponding ORM repository instance.

3. Use the previously created **OptionsTranslator** within the required methods to convert:

- Generic `FindOptions` into ORM-specific query options
- Partial entities into ORM-compatible partial representations

## Implement OrmModule interface:

- Pass the data source equivalent as generic type, so you can return this data source in getDataSource method
- It's better to add

Set `synchronize: true` in _/src/config/db.ts_ if you want to apply entity changes, or add a new one, synchronously.

```ts /src/config/db.ts
const AppDataSource = new DataSource({
  ...,
  synchronize: true,
})
```

- Be aware that this should be set to `true` only in the development environment, and once you finish, turn it back to `false`

# How to use FindOptionsBuilder

## create the builder instance:

```ts
const findOptions = FindOptionsBuilder.create()
```

## Build the FindOptions

The `build` method returns the final constructed `FindOptions` object.

**What it does return**

- Returns a shallow copy of the internal options object.

- Prevents direct mutation of the internal builder state.

- Produces the final configuration ready to be passed to the repository or ORM.

### Example

```ts
const options = findOptions
  .where({ title: 'GraphQL' })
  .addOrderBy('createdAt', 'DESC')
  .take(10)
  .skip(0)
  .build()
```

`options` will be:

```ts
{
  where: { title: 'GraphQL' },
  orderBy: { createdAt: 'DESC' },
  take: 10,
  skip: 0
}
```

### Typical Usage Pattern

```ts
const options = FindOptionsBuilder.create()
  .where({ isPublished: true })
  .take(20)
  .build()

// Pass to repository
repository.find(options)
```

## `where` Method:

### Using AND Operator (Default Behavior)

Passing an object applies the AND operator between fields:

```ts
findOptions.where({
  title: 'GraphQL',
  name: 'Published author!'
})
```

Equivalent SQL:

```sql
  WHERE title = 'GraphQL' AND name = 'Published author!';
```

### Using OR Operator

To use OR, pass an array of conditions:

```ts
findOptions.where([
  title: 'GraphQL',
  title: 'RESTfull API'
])
```

Equivalent SQL:

```sql
  WHERE title = 'GraphQL' OR title = 'RESTfull API';
```

### Nested AND / OR Conditions

You can combine logical operators using `AND` and `OR` keys.

✅ Example 1:

```ts
findOptions.where({
  AND: [
    name: 'Published author!',
    OR: [
      title: 'GraphQL',
      title: 'RESTfull API'
    ]
  ],
})
```

Equivalent SQL:

```sql
  WHERE name = 'Published author!'
  AND (title = 'GraphQL' OR title = 'RESTfull API');
```

✅ Example 2:

```ts
findOptions.where({
  OR: [
    title: 'RESTfull API'
    AND: [
      title: 'GraphQL',
      name: 'Published author!',
    ]
  ],
})
```

Equivalent SQL:

```sql
  WHERE title = 'RESTfull API'
  OR (name = 'Published author!' AND title = 'GraphQL');
```

### Important Notes

- Passing an object → uses `AND`

- Passing an array → uses `OR`

- Use explicit `AND` and `OR` keys for nested logic

- Each condition inside `AND` or `OR` must be an object

## `andWhere` Method:

This method accepts only an object.
It always appends conditions using the AND operator to the existing query.

### Basic AND condition

```ts
findOptions.andWhere({
  title: 'GraphQL',
  name: 'Published author!'
})
```

Equivalent SQL:

```sql
  AND title = 'GraphQL' AND name = 'Published author!';
```

### Using Nested OR inside `andWhere`

```ts
findOptions.andWhere({
  OR: [
    title: 'RESTfull API'
    title: 'GraphQL',
  ],
})
```

Equivalent SQL:

```sql
  AND (title = 'RESTful API' OR title = 'GraphQL');
```

## `orWhere` Method:

This method also accepts only an object.
It appends conditions using the OR operator to the existing query.

### Basic OR condition

```ts
findOptions.orWhere({
  title: 'GraphQL',
  name: 'Published author!'
})
```

Equivalent SQL:

```sql
  OR (title = 'GraphQL' AND name = 'Published author!');
```

#### Important Notes

- Both andWhere and orWhere accept only an object

- Inside the object:
  - Multiple fields → combined with AND
  - Use OR: [] or AND: [] for nested logic

- Each nested condition inside AND or OR must be an object

## `select` Method:

The `select` method allows you to **specify which fields to include or exclude** in the query result.
You can select **top-level fields** or **nested fields**.

### Basic Example: Select Top-Level Fields

```ts
findOptions.select({
  id: true,
  firstName: true,
  lastName: true
})
```

**Result:**

- Only `id`, `firstName`, and `lastName` will be returned.

- All other fields are ignored.

### Example: Nested Selection

```ts
findOptions.select({
  id: true,
  title: true,
  comment: {
    id: true,
    content: true,
    createdAt: true
  }
})
```

- Top-level fields: `id`, `title`

- Nested object `comment` includes only `id`, `content`, and `createdAt`.

### Example: Exclude Field

```ts
findOptions.select({
  id: false,
  updatedAt: false
})
```

- Top-level fields `id` and `updatedAt` are excluded from the result.

- All other fields are included by default.

### Example: Exclude nested Field

```ts
findOptions.select({
  id: true,
  firstName: true,
  lastName: true,
  user: {
    password: false
  }
})
```

- Top-level fields `id` `firstName` and `lastName` are included.

- nested field `user.password` is excluded.

- Other nested fields inside `user` are included by default.

#### Notes

- `true` → include the field

- `false` → exclude the field

- Use nested objects to control inclusion/exclusion for sub-objects

` Ideal for optimizing queries and avoiding unnecessary data

## `andSelect` Method:

The `andSelect` method works the same way as the `select` method.

It allows you to add additional fields to the existing selection instead of replacing it.

### Example

```ts
findOptions
  .select({
    id: true,
    firstName: true
  })
  .andSelect({
    lastName: true
  })
```

### Nested Example

```ts
findOptions
  .select({
    id: true
  })
  .andSelect({
    user: {
      email: true
    }
  })
```

## `relations` Method:

The `relations` method defines all relations to be loaded in the query.

### Basic Example

```ts
findOptions.relations({
  user: true,
  comments: true
})
```

This loads the `user` and `comments` relations.

### Example with Configuration

```ts
findOptions.relations({
  comments: {
    where: { isPublished: true },
    select: { id: true, content: true }
  }
})
```

This loads comments with filtering and field selection.

### Nested Relations Example

```ts
findOptions.relations({
  comments: {
    relations: {
      author: true
    }
  }
})
```

This loads `comments` and `comments.author`

## `addRelation` Method

The addRelation method adds a single relation to the existing relations configuration.

### Example: Simple Relation

```ts
findOptions.addRelation('user')
```

Equivalent to:

```ts
relations({
  user: true
})
```

### Example: Relation with Configuration

```ts
findOptions.addRelation('comments', {
  where: { isPublished: true },
  select: { id: true, content: true }
})
```

### Example: Add Multiple Relations Step by Step

```ts
findOptions.addRelation('user').addRelation('comments', {
  relations: {
    author: true
  }
})
```

## `orderBy` Method

The orderBy method defines the sorting configuration for the query.
It accepts an `OrderConfig` object where:

- The key is the field name

- The value is the sorting direction: `'ASC'` or `'DESC'`

### Example

```ts
findOptions.orderBy({
  createdAt: 'DESC',
  title: 'ASC'
})
```

Equivalent SQL:

```sql
  ORDER BY createdAt DESC, title ASC;
```

## `addOrderBy` Method

The `addOrderBy` method adds a single field to the existing order configuration.

### Example

```ts
findOptions.addOrderBy('createdAt', 'DESC').addOrderBy('title', 'ASC')
```

Equivalent SQL:

```sql
ORDER BY createdAt DESC, title ASC;
```

## Pagination Methods

### `skip` Method

The `skip` method defines how many records to skip (offset).

#### Example

```ts
findOptions.skip(10)
```

Equivalent SQL:

```sql
  OFFSET 10;
```

### `take` Method

The `take` method defines the maximum number of records to return (limit).

#### Example

```ts
findOptions.take(20)
```

Equivalent SQL:

```sql
  LIMIT 20;
```

# Layered Architecture

**How to create a new layer in the architecture**

1. Create a new entity in the _/src/entities/_ directory

```ts /src/entities/category.entity.ts
@Entity('category', { schema: 'manga_online' })
export class Category {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'name', length: 50 })
  name: string

  ... rest Columns
}
```

2. Create an instance of repository in the _/src/config/instances_ file using **AppDataSource.getRepository()** method, and pass your new Entity as an argument

```ts /src/config/instances.ts
import { Category } from '../entities/category.entity'

export const categoryRepository = AppDataSource.getRepository(Category)
```

3. Create a new service that extends **BaseService** class in the _/src/services/_ directory

```ts /src/services/category.service.ts
import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { BaseService } from '../core/base.service'
import { Repository } from 'typeorm'

export class CategoryService extends BaseService<Category, FindCategoryParams> {
  constructor(categoryRepository: Repository<Category>) {
    super(categoryRepository, 'category')
  }
}
```

- Use dependency injection to inject your new repository into **BaseService**
- The second argument in `super` function refers to the table name in the database.
- Generic type argument `Category` is the entity of the category table in the database
- Generic type **FindCategoryParams** is an optional argument, but as long as you are using the `findAll()` method directly from `BaseService`, pass it. You can create one by generating a new folder has the same table name in the _/src/dtos/_ directory, and then create a new file in it:

```ts /src/dtos/category/find-category.params.ts
import { IsOptional, IsString } from 'class-validator'
import { BaseFilterParams } from '../../common/filter.params'

export class FindCategoryParams implements Partial<BaseFilterParams> {
  @IsOptional()
  @IsString()
  name?: string
}
```

- Of course, you have choice to implement your new class using **Partial<BaseFilterParams>**
- Use, if you want, the decorators from the `class-validator` package.

4. Create an instance of the service class in _/src/config/instances_ and pass your entity's repository into it

```ts /src/config/instances.ts
import { Category } from '../entities/category.entity'
import { CategoryService } from '../services/category.service' // a new line

export const categoryRepository = AppDataSource.getRepository(Category)
export const categoryService = new CategoryService(categoryRepository) // a new line
```

5. Generate a new contoller layer in the _/src/controllers/_ directory

```ts /src/controllers/category.controller.ts
import { BaseController } from '../core/base.controller'
import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { CategoryService } from '../services/category.service'

export class CategoryController extends BaseController<
  Category,
  CategoryService,
  FindCategoryParams
> {
  constructor(categoryService: CategoryService) {
    super(categoryService, 'manga')
  }
}
```

- Again, inject the service dependency into **BaseController**
- Pass _Category entity_, _CategoryService_, and _FindCategoryParams_ as **Generic type arguments**
- Again, as long as you use the `findAll()` method from `BaseService`, you need to pass _FindCategoryParams_

6. Generate an instance of the contoller class in _/src/config/instances.ts_ and pass your entity's repository into it

```ts /src/config/instances.ts
import { Category } from '../entities/category.entity'
import { CategoryService } from '../services/category.service'
import { CategoryController } from '../controllers/category.controller' // a new line

export const categoryRepository = AppDataSource.getRepository(Category)
export const categoryService = new CategoryService(categoryRepository)
export const categoryController = new CategoryController(categoryService) // a new line
```

7. Now, you are ready to use the new contoller's methods for your routes

```ts /backend/src/routers/category.route.ts
const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, categoryController.findAll)
  .post(
    authController.authProtect,
    validateBodyDto(CreateCategoryDto),
    permissionsController.restrictTo('add_category'),
    categoryController.creat
  )
```

To know how to use different middlewares, see **The middlewares section**

# Middlewares

**How to you use different middleware in routes?**

### Auth Protect

To restrict accessibility and actions to registered users.

```ts
router.post('/', authController.authProtect, mangaController.creat)
```

### Restrict Roles

To restrict to performing certain actions in HTTP requests to certain roles.

```ts
router.post(
  '/',
  authController.authProtect,
  permissionsController.restrictTo('add_manga'),
  mangaController.creat
)
```

#### Considerations:

1. the argument of restrictTo middleware must be literally exist in database's permissions table within name column
2. if the permission not there, and you want to restrict to a new action, you must create manually a new permission with the admin aggreement in the table itself
3. if you want this middleware to work well, you must ensure whether a specific role has the required permission before adding or removing it from the permission_role table. The admin has the full control over this, but as a developer, once you have the admin’s permission, you should take that into account.
4. make sure to add authProtect middleware first; otherwise, the restrictTo middleware will be useless
5. If yu want admin-only you haven't to add any argument. and so, nothing to insert into permissions table

### Sanitize Body Fields

Every time you would use request body (usually for create or update actions), you must first generate a DTO class for each specific action in _/src/dtos/[tableName]/_.

```ts
import { IsNotEmpty, IsString, Length } from 'class-validator'

export class CreateCategoryDto {
  @Expose()
  @Length(2, 50)
  @IsNotEmpty()
  @IsString()
  name: string

  @Expose()
  @Length(2, 50)
  @IsNotEmpty()
  @IsString()
  slug: string
}
```

use **class-validator** package to add some decorators.

- You can add as many decorators as you need, but most one is the **@Expose**. If you forget it, the middleware is going to sanitize it.
- You can create other DTO class for update request, or use `Factory Pattern` to create a static method that returns class. this class inherits all parent class properties with its decorators

```ts
export class CreateCategoryDto {
  @Expose()
  @Length(2, 50)
  @IsNotEmpty()
  @IsString()
  name: string

  @Expose()
  @Length(2, 50)
  @IsOptional()
  @IsString()
  slug: string

  static createUpdateDto() {
    class UpdateCategoryDto extends CreateCategoryDto {
      @Expose()
      @Length(2, 50)
      @IsOptional()
      @IsString()
      name: string
    }
  }
}
```

- That would be enough if all properties are having **@IsOptional()**, but because some property have **@IsNotEmpty()** decorator you must change it to **@IsOptional()**.
- If you want to exclude a property from DTO update class, you have two cases:

1. if this property has **@IsNotEmpty()**: modify it to **@IsOptional()** first, and then add **@Exclude()**.

```ts
  static createUpdateDto() {
    class UpdateCategoryDto extends CreateCategoryDto {
        @Exclude()
        @IsOptional()
        name: string
    }
  }
```

2. if the property already has **@IsOptional()** decorator, just add **@Exclude()**

```ts
  static createUpdateDto() {
    class UpdateCategoryDto extends CreateCategoryDto {
        @Exclude()
        slug: string
    }
  }
```

Now, you are ready to create a new file for DTO update class in _/src/dtos/[tableName]/_ directory

```ts
import { CreateCategoryDto } from './create-category.dto'

export const UpdateCategoryDto = CreateCategoryDto.createUpdateDto()
```

Next, add **validateBodyDto** middleware to check if body fields meet requirements and drop down unessencial ones to protect your database.

```ts
router.post(
  '/',
  authController.authProtect,
  permissionsController.restrictTo('add_category'),
  validateBodyDto(CreateCategoryDto),
  categoryController.creat
)
router.patch(
  '/:id',
  authController.authProtect,
  permissionsController.restrictTo('edit_category'),
  validateBodyDto(UpdateCategoryDto),
  categoryController.update
)
```

### Valid Required Params

As long as you use params within your URL, add this middleware to check if they are valid.

```ts
router.get(
  '/:authorId/type/:type/manga',
  validRequiredParams([
    { param: 'authorId', isNumric: true },
    { param: 'type', isNumric: true }
  ]),
  authorController.findOwnManga
)
```

Pass an array contains objects, where each has two properties:

- param: defines the parameter name (string)
- isNumric: set to true if you want to ensure the parameter is numeric

Otherwise, if you only need to check :id parameter, you don't need to pass any array.
But if you have additional parameters along with :id, you must pass something like:
`[{ param: 'id', isNumric: true }, { param: 'slug', isNumric: false }]`

### Filter + Pagination + Sortation

every time you would use findAll method like `categoryController.findAll` you must first pass **setFilter** and **setPaginationSortation** middlewares.

```ts
router
  .route('/')
  .get(setFilter, setPaginationSortation, mangaController.findAll)
```

- every time you use update or create methods

## User Middlewares

### Prevent Users and Guests

At the very least, prevent users and guests from performing admin-only actions. I said 'at least' because the admin can grant permissions to any role, but for security reasons this middleware must still block users and guests, even if the admin assigns such permissions to them.

```ts
.delete(
  authController.authProtect,
  validRequiredParams([
    { param: 'id', isNumric: true },
    { param: 'commentId', isNumric: true }
  ]),
  permissionsController.restrictTo('delete_comment'),
  restrictToUser,
  commentController.deleteCommentByAdmin
)
```

### Set User Filter

this middleware is more specialized than regular `setFilter`. It's more advanced and essentially sanitizes queries to prevent exposing sensitive data.
(I thought about adding another table, `profiles`, to seperate sensetive data from the regular data. But that needs more study-case)

```ts
router.get(
  '/',
  setUserFilter,
  setPaginationSortation,
  userController.findAllUser
)
```

# STMP server

How to add a new mail template:

1. Go to the _/src/view/email/_ directory, create a new `pug file`, and put this template in it

```pug
extends baseEmail

block content
  p مرحبا #{firstName},
  p ضع عنوانا فرعيا:
  table.btn.btn-primary(role='presentation', border='0', cellpadding='0', cellspacing='0')
    tbody
      tr
        td(align='right')
          table(role='presentation', border='0', cellpadding='0', cellspacing='0')
            tbody
              tr
                td
                  a(href=`${url}`, target='_blank') ضع هنا صيغة مناسبة للإجراء
  p توصية بتجاهل الرسالة إن لم تكن من المستخدم نفسه
```

2. save a `pug file` name, and open _/src/utils/sendTemplate.class.ts/_. in the bottom, generate a new class like this:

```ts
export class SendCustomTemplate implements SendTemplate {
  template = 'pugFileName' // change it to the new pug file name
  subject = 'Mail subject' // change it to mail subject

  constructor(
    private readonly emailInstance: Email,
    private readonly user: UserResponseDto,
    private readonly url: string
  ) {}

  public async send() {
    const html = pug.renderFile(
      `${__dirname}/../view/email/${this.template}.pug`,
      {
        firstName: this.user.username.split(' ')[0],
        url: this.url,
        subject: this.subject
      }
    )

    await this.emailInstance.send(html, this.user.email, this.subject)
  }
}
```

The only changes you have to do:

- A class's appropriate name
- Its template propety that must have the same `pug file` name
- An alignment subject for mail in subject property.

3. Now, You are ready to use the `class` in your request handlers

```ts
import { emailController } from '../config/instances'

requestHanlder = catchAsync((req, res, next) => {
  const user = await this.userService.findUserByEmailOrUsername(req.body.email)

  const url = `${req.protocol}://${req.get('host')}/users/custom-route`

  await new SendPasswordReset(emailController, user, url).send()

  // ... response
})
```

you must import emailController as shown above

# Response Classes

There already usefull response classes you can use:

### OkResponse:

for `200` responses, it is essencial to pass `res` argument and optionally either `data` or a `message`

```ts
new OkResponse(res, data).send()
```

If there is no data to return, you can send a `message` instead

```ts
new OkResponse(res, undefined, 'Logout is succeeded').send()
```

### OkResponseWithMetadata

It is `200` response that used along with `pagination`. So, it needs more optional arguments such as `offset`, `limit`, and the `count` of corresponding rows.

```ts
new OkResponseWithMetadata(
  res,
  manga,
  pagination.offset,
  pagination.limit,
  total
).send()
```

- There is no `message` argument
- The `offset`, `limit`, and `count` arguments are optional, with defaul values of `0`, `20`, and `data.lengeth`, respectively

### CreatedResponse

It's for `201` response. It accepts `res` and `new data` arguments

```ts
new CreatedResponse(res, newComment).send()
```

### AcceptedResponse

It's for `202`. It accespts `res` and `message` arguments

```ts
new AcceptedResponse(res, 'Check your email to confirm your account').send()
```

**Important:** must to invoke `send()` method to be able to send the response

## How to create other response class

1. If the response is for a `2**`, go to the _/src/utils/successfulResponse.class.ts_ file
2. create a new class that implements **CustomResponse** interface

```ts
export class DeleteResponse implements CustomResponse {
  constructor(private readonly res: Response) {}

  send(): void {
    this.res.sendStatus(204)
  }
}
```

3. If you want to add another group of responses such as `3**`, `4**`, or `5**`, create a new file in the _/src/utils/_ directory and follow the same approach as in step 2

### Why don't you need to generate a `DeleteResponse` class?

The current `204` response is simple; It doesn't warrant creating a class for it. However, if you later need to send a JSON body, you could create one

### Why isn't it worth to generate `Error  Repsonse` classes?

The responsibility of error responses is currently lies with the global error handler with the `AppError` class.
