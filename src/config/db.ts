import { DataSource } from 'typeorm'
import 'dotenv/config'
import { Users } from '../entities/users.entity'
import { Chapter } from '../entities/chapter.entity'
import { Author } from '../entities/author.entity'
import { AuthorManga } from '../entities/authorManga.entity'
import { Category } from '../entities/category.entity'
import { Comictype } from '../entities/comictype.entity'
import { CommentLikes } from '../entities/commentLikes.entity'
import { Comments } from '../entities/comments.entity'
import { CommentReactions } from '../entities/commentReactions.entity'
import { Manga } from '../entities/manga.entity'
import { Page } from '../entities/page.entity'
import { Permissions } from '../entities/permissions.entity'
import { PermissionRole } from '../entities/permissionRole.entity'
import { Reviews } from '../entities/reviews.entity'
import { ReviewReactions } from '../entities/reviewReactions.entity'
import { Roles } from '../entities/roles.entity'
import { Status } from '../entities/status.entity'
import { Tag } from '../entities/tag.entity'

const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3306', 10),
  username: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  synchronize: process.env.NODE_ENV === 'development',
  logging: false,
  entities: [
    Users,
    Chapter,
    Author,
    AuthorManga,
    Category,
    Comictype,
    Comments,
    CommentLikes,
    CommentReactions,
    Manga,
    Page,
    Permissions,
    PermissionRole,
    Reviews,
    ReviewReactions,
    Roles,
    Status,
    Tag
  ],
  migrations: [__dirname + '/migrations/*.{ts}']
})

export default AppDataSource
