import {
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn
} from 'typeorm'
import { AuthorManga } from './authorManga.entity'
import { Category } from './category.entity'
import { Chapter } from './chapter.entity'
import { Status } from './status.entity'
import { Comictype } from './comictype.entity'
import { Users } from './users.entity'
import { Tag } from './tag.entity'
import { Reviews } from './reviews.entity'

@Index('unique_slug', ['slug'], { unique: true })
@Index('indx_name', ['name'], {})
@Index('indx_otherNames', ['otherNames'], {})
@Index('fk_manga_status', ['statusId'], {})
@Index('fk_manga_users', ['userId'], {})
@Index('fk_manga_types', ['typeId'], {})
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

  @Column('timestamp', {
    name: 'created_at',
    default: () => 'CURRENT_TIMESTAMP'
  })
  createdAt: Date

  @Column('timestamp', {
    name: 'updated_at',
    default: () => 'CURRENT_TIMESTAMP'
  })
  updatedAt: Date

  // @OneToMany(() => AuthorManga, (authorManga) => authorManga.manga)
  // authorMangas: AuthorManga[]

  // @ManyToMany(() => Category, (category) => category.manga)
  // categories: Category[]

  // @OneToMany(() => Chapter, (chapter) => chapter.manga)
  // chapters: Chapter[]

  // @ManyToOne(() => Status, (status) => status.manga, {
  //   onDelete: 'NO ACTION',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'status_id', referencedColumnName: 'id' }])
  // status: Status

  // @ManyToOne(() => Comictype, (comictype) => comictype.manga, {
  //   onDelete: 'NO ACTION',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'type_id', referencedColumnName: 'id' }])
  // type: Comictype

  // @ManyToOne(() => Users, (users) => users.manga, {
  //   onDelete: 'NO ACTION',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  // user: Users

  // @ManyToMany(() => Tag, (tag) => tag.manga)
  // @JoinTable({
  //   name: 'manga_tag',
  //   joinColumns: [{ name: 'manga_id', referencedColumnName: 'id' }],
  //   inverseJoinColumns: [{ name: 'tag_id', referencedColumnName: 'id' }],
  //   schema: 'manga_online'
  // })
  // tags: Tag[]

  // @OneToMany(() => Reviews, (reviews) => reviews.manga)
  // reviews: Reviews[]
}
