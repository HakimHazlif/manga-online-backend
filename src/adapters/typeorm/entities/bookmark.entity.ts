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
  @PrimaryGeneratedColumn('uuid', {
    name: 'id'
  })
  id: string

  @Column('uuid', { name: 'user_id' })
  userId: string

  @Column('uuid', { name: 'manga_id', nullable: true })
  mangaId: string | null

  @Column('uuid', { name: 'chapter_id', nullable: true })
  chapterId: string | null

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
