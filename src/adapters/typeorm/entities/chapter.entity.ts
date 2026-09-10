import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { Page } from './page.entity'
import { User } from './users.entity'
import { Bookmark } from './bookmark.entity'
import { Favorite } from './favorite.entity'
import { IChapter } from '../../../features/chapter/chapter.interface'

// @Index('fk_chapter_manga', ['mangaId'], {})
@Entity('chapter', { schema: 'manga_online' })
export class Chapter implements IChapter {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id'
  })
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

  @Column('uuid', { name: 'manga_id' })
  mangaId: string

  @Column('uuid', { name: 'user_id' })
  userId: string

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
