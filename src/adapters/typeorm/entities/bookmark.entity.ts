import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm'
import { BookmarkStatus } from '../../../features/bookmark/enums/BookmarkStatus'
import { Manga } from './manga.entity'
import { User } from './users.entity'
import { Chapter } from './chapter.entity'
import { IBookmark } from '../../../features/bookmark/bookmark.interface'

@Entity({ name: 'bookmarks' })
@Index('user_manga_unique', ['userId', 'mangaId'], {
  unique: true,
  where: '"chapter_id" IS NULL'
})
@Index('user_chapter_unique', ['userId', 'chapterId'], {
  unique: true,
  where: '"manga_id" IS NULL'
})
@Check(`
  (manga_id IS NOT NULL AND chapter_id IS NULL) 
  OR (manga_id IS NULL AND chapter_id IS NOT NULL)
`)
export class Bookmark implements IBookmark {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('int', { name: 'user_id', unsigned: true })
  userId: number

  @Column('int', { name: 'manga_id', unsigned: true, nullable: true })
  mangaId: number | null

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

  @ManyToOne(() => Manga, (manga) => manga.bookmarks, {
    nullable: true,
    onDelete: 'CASCADE'
  })
  manga: Manga

  @ManyToOne(() => Chapter, (chapter) => chapter.bookmarks, {
    nullable: true,
    onDelete: 'CASCADE'
  })
  chapter: Chapter
}
