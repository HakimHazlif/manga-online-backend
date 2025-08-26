# Database development:

If you want to apply synchronously your changes on entities go to _/src/config/db.ts_ and assing true to synchronize property

```/src/config/db.ts
const AppDataSource = new DataSource({
  ...,
  synchronize: true,
})
```

# Layered Architecture

**How to create a new layer in the architecture**

1. Create a new entity in the _/src/entities/_ directory

```/src/entities/category.entity.ts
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

```/src/config/instances.ts
import { Category } from '../entities/category.entity'

export const categoryRepository = AppDataSource.getRepository(Category)
```

3. Create a new service that extends **BaseService** class in the _/src/services/_ directory

```/src/services/category.service.ts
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
- `Category` is the entity of the category table in the database
- Generic type **FindCategoryParams** is an optional argument, but as long as you are using the `findAll()` method directely from `BaseService`, pass it. You can create one by generating a new folder has the same table name in the _/src/dtos/_ directory, and then create a new file in it:

```/src/dtos/category/find-category.params.ts
import { IsOptional, IsString } from 'class-validator'
import { BaseFilterParams } from '../../common/filter.params'

export class FindCategoryParams implements Partial<BaseFilterParams> {
  @IsOptional()
  @IsString()
  name?: string
}
```

- Of course, you have choice to implement your new class using **Partial<BaseFilterParams>**
- Use, if you want, the injections from the `class-validator` package.

4. Create an instance of the service class in _/src/config/instances_ and pass your entity's repository into it

```/src/config/instances.ts
import { Category } from '../entities/category.entity'
import { CategoryService } from '../services/category.service' // a new line

export const categoryRepository = AppDataSource.getRepository(Category)
export const categoryService = new CategoryService(categoryRepository) // a new line
```

5. Generate a new contoller layer in the _/src/controllers/_ directory

```/src/controllers/category.controller.ts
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

6.  Generate an instance of the contoller class in _/src/config/instances.ts_ and pass your entity's repository into it

```/src/config/instances.ts
import { Category } from '../entities/category.entity'
import { CategoryService } from '../services/category.service'
import { CategoryController } from '../controllers/category.controller' // a new line

export const categoryRepository = AppDataSource.getRepository(Category)
export const categoryService = new CategoryService(categoryRepository)
export const categoryController = new CategoryController(categoryService) // a new line
```

7. Now, you are ready to use the new contoller's methods for your routes

```/backend/src/routers/category.route.ts
const router = express.Router()

router
  .route('/')
  .get(setFilter, setPaginationSortation, categoryController.findAll)
  .post(
    authController.authProtect,
    restrictTo('add_category'),
    sanitizeBodyFields('add', ['manga']),
    categoryController.creat
  )
```

To know how to use different middlewares, see **The middlewares section**

# Middlewares

**How to you use different middleware in routes?**

### Auth Protect

To restrict accessibility and actions to registered users.

```
router.post('/',
  authController.authProtect,
  mangaController.creat
)
```

### Restrict Roles

To restrict to performing certain actions in HTTP requests to certain roles.

```
router.post('/',
  authController.authProtect,
  restrictTo('add_manga'),
  mangaController.creat
)
```

#### Considerations:

1. the argument of restrictTo middleware must be literally exist in database's permissions table within name column
2. if the permission not there, and you want to restrict to a new action, you must create manually a new permission with the admin aggreement in the table itself
3. if you want this middleware to work well, you must ensure whether a specific role has the required permission before adding or removing it from the permission_role table. The admin has the full control over this, but as a developer, once you have the admin’s permission, you should take that into account.
4. make sure to add authProtect middleware first; otherwise, the restrictTo middleware will be useless

### Sanitize Body Fields

Every time you would use an update or create action, you must first pass **sanitizeBodyFields** middleware to remove unnecessary fields and protect your database.

```
router.post('/',
  authController.authProtect,
  restrictTo('add_category'),
  sanitizeBodyFields(['manga']),
  categoryController.creat
)
```

#### Considerations:

1. You don't need to add 'id', 'createdAt', and 'updatedAt' because they are handled by the middleware itself.
2. if there any other fields you don't need to consider, simply pass nothing

```
  sanitizeBodyFields(),
```

3. If you have a Many-to-One relationship within your entity

```
@Entity()
class Category {
  ... category columns

  @ManyToOne(() => Manga, (manga) => manga.categories, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'manga_id', referencedColumnName: 'id' })
  manga: Manga
}
```

And you've used it through its controller

```
export class CategoryController extends BaseController<
  Category,
  CategoryService,
  FindCategoryParams
> {
  constructor(categoryService: CategoryService) {
    super(categoryService, 'manga') // you've passed 'manga' property to be considered while read operations
  }
}
```

then you must skip this property during write operations. Unless you intend to update the associated data as well—in that case, you need to be very careful.

```
  sanitizeBodyFields(['manga']),
```

### Valid Required Params

As long as you use params within your URL, add this middleware to check if they are valid.

```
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

every time you would use findAll method like _categoryController.findAll_ you must first pass **setFilter** and **setPaginationSortation** middlewares.

```
router
  .route('/')
  .get(setFilter, setPaginationSortation, mangaController.findAll)
```

- every time you use update or create methods

# STMP server

How to add a new mail template:

1. Go to the _/src/view/email/_ directory, create a new `pug file`, and put this template in it

```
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

```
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

```
import { emailController } from '../config/instances'

requestHanlder = catchAsync((req, res, next) => {
  const user = await this.userService.findUserByEmailOrUsername(
      req.body.email
    )

  const url = `${req.protocol}://${req.get('host')}/users/custom-route`

  await new SendPasswordReset(emailController, user, url).send()

  // ... response
})

```

you must import emailController as shown above
