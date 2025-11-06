import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { User } from './users.entity'
import { Chapter } from './chapter.entity'

@Entity({ name: 'favorites' })
@Unique('user_manga_chapter_favorite_unique', [
  'userId',
  'mangaId',
  'chapterId'
])
export class Favorite {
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

  @ManyToOne(() => User, (user) => user.favorites, { onDelete: 'CASCADE' })
  user: User

  @ManyToOne(() => Manga, (manga) => manga.favorites, { onDelete: 'CASCADE' })
  manga: Manga

  @ManyToOne(() => Chapter, (chapter) => chapter.favorites, {
    nullable: true,
    onDelete: 'CASCADE'
  })
  chapter: Chapter | null
}
