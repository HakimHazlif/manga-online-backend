import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm'
import { BookmarkStatus } from '../types/bookmark.type'
import { Manga } from './manga.entity'
import { User } from './users.entity'
import { Chapter } from './chapter.entity'

@Entity({ name: 'bookmarks' })
@Unique('user_manga_chapter_bookmark_unique', [
  'userId',
  'mangaId',
  'chapterId'
])
export class Bookmark {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('int', { name: 'user_id', unsigned: true })
  userId: number

  @Column('int', { name: 'manga_id', unsigned: true })
  mangaId: number

  @Column('int', { name: 'chapter_id', unsigned: true, nullable: true })
  chapterId: number | null

  @Column('enum', { enum: BookmarkStatus, default: BookmarkStatus.OnHold })
  status: BookmarkStatus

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

  @ManyToOne(() => User, (user) => user.bookmarks, { onDelete: 'CASCADE' })
  user: User

  @ManyToOne(() => Manga, (manga) => manga.bookmarks, { onDelete: 'CASCADE' })
  manga: Manga

  @ManyToOne(() => Chapter, (chapter) => chapter.bookmarks, {
    nullable: true,
    onDelete: 'CASCADE'
  })
  chapter: Chapter | null
}
