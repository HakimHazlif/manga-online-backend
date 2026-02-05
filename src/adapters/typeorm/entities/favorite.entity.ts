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
import { Manga } from './manga.entity'
import { User } from './users.entity'
import { Chapter } from './chapter.entity'
import { IFavorite } from '../../../features/favorite/favorite.interface'

@Entity({ name: 'favorites' })
@Index('user_manga_favorite_unique', ['userId', 'mangaId'], {
  unique: true,
  where: '"chapter_id" IS NULL'
})
@Index('user_chapter_favorite_unique', ['userId', 'chapterId'], {
  unique: true,
  where: '"manga_id" IS NULL'
})
@Check(`
  (manga_id IS NOT NULL AND chapter_id IS NULL) 
  OR (manga_id IS NULL AND chapter_id IS NOT NULL)
`)
export class Favorite implements IFavorite {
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
