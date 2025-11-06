import {
  AfterInsert,
  AfterRemove,
  AfterUpdate,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { Category } from './category.entity'
import { Chapter } from './chapter.entity'
import { Status } from './status.entity'
import { Comictype } from './comictype.entity'
import { User } from './users.entity'
import { Rating } from './rating.entity'
import { Author } from './author.entity'
import { Post } from './post.entity'
import AppDataSource from '../config/db'
import { Bookmark } from './bookmark.entity'
import { Favorite } from './favorite.entity'

@Index('unique_slug', ['slug'], { unique: true })
@Index('indx_name', ['name'], {})
@Index('indx_otherNames', ['otherNames'], {})
@Entity('manga', { schema: 'manga_online' })
export class Manga {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'name', length: 250 })
  name: string

  @Column('varchar', { name: 'slug', unique: true, length: 255 })
  slug: string

  @Column('int', { name: 'status_id' })
  statusId: number

  @Column('varchar', { name: 'author', nullable: true, length: 250 })
  author: string | null

  @Column('varchar', { name: 'otherNames', nullable: true, length: 250 })
  otherNames: string | null

  @Column('varchar', { name: 'releaseDate', nullable: true, length: 20 })
  releaseDate: string | null

  @Column('varchar', { name: 'summary', nullable: true, length: 5000 })
  summary: string | null

  @Column('tinyint', { name: 'cover', nullable: true, width: 1 })
  cover: boolean | null

  @Column('tinyint', { name: 'hot', nullable: true, width: 1 })
  hot: boolean | null

  @Column('tinyint', { name: 'caution', width: 1, default: () => "'0'" })
  caution: boolean

  @Column('int', { name: 'views', nullable: true, default: () => "'0'" })
  views: number | null

  @Column('longtext', { name: 'bulkStatus', nullable: true })
  bulkStatus: string | null

  @Column('varchar', { name: 'artist', nullable: true, length: 255 })
  artist: string | null

  @Column('int', { name: 'type_id', nullable: true, unsigned: true })
  typeId: number | null

  @Column('int', { name: 'user_id', unsigned: true })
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

  @ManyToMany(() => Author, (author) => author.manga)
  authors: Author[]

  @ManyToMany(() => Category, (category) => category.manga)
  categories: Category[]

  @OneToMany(() => Chapter, (chapter) => chapter.manga)
  chapters: Chapter[]

  @ManyToOne(() => Status, (status) => status.manga, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'status_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_manga_status'
    }
  ])
  status: Status

  @ManyToOne(() => Comictype, (comictype) => comictype.manga, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'type_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_manga_types'
    }
  ])
  type: Comictype

  @ManyToOne(() => User, (user) => user.manga, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn()
  user: User

  @OneToMany(() => Bookmark, (bookmark) => bookmark.manga)
  bookmarks: Bookmark[]

  @OneToMany(() => Favorite, (favorite) => favorite.manga)
  favorites: Favorite[]

  @OneToMany(() => Rating, (rating) => rating.manga)
  ratings: Rating[]

  @Column('float', { name: 'rating_score', default: 0 })
  ratingScore: number

  @Column('int', { name: 'ratings_count', default: 0 })
  ratingsCount: number

  @Column('int', { name: 'bookmarks_count', default: 0 })
  bookmarksCount: number

  @Column('int', { name: 'favorites_count', default: 0 })
  favoritesCount: number

  @AfterInsert()
  @AfterUpdate()
  @AfterRemove()
  async updateMangaStats() {
    const ratingRepo = AppDataSource.getRepository(Rating)
    const bookmarkRepo = AppDataSource.getMongoRepository(Bookmark)
    const favoriteRepo = AppDataSource.getMongoRepository(Favorite)
    const mangaRepo = AppDataSource.getRepository(Manga)

    const { avg, ratingCount } = await ratingRepo
      .createQueryBuilder('rating')
      .select('AVG(rating.score)', 'avg')
      .addSelect('COUNT(rating.id)', 'count')
      .where('rating.mangaId = :mangaId', { mangaId: this.id })
      .getRawOne()

    const { bookmarkCount } = await bookmarkRepo
      .createQueryBuilder('bookmarks')
      .select('COUNT(bookmarks.id)', 'count')
      .where('bookmarks.mangaId = :mangaId', { mangaId: this.id })
      .getRawOne()

    const { favoriteCount } = await favoriteRepo
      .createQueryBuilder('favorites')
      .select('COUNT(favorites.id)', 'count')
      .where('favorites.mangaId = :mangaId', { mangaId: this.id })
      .getRawOne()

    await mangaRepo.update(this.id, {
      ratingScore: avg || 0,
      bookmarksCount: parseInt(bookmarkCount) || 0,
      favoritesCount: parseInt(favoriteCount) || 0,
      ratingsCount: parseInt(ratingCount) || 0
    })
  }
}
