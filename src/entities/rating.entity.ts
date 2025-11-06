import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { User } from './users.entity'

@Entity('ratings', { schema: 'manga_online' })
@Check(`'rating' >= 1 AND 'rating' <= 5`)
@Unique('user_manga_rating_unique', ['userId', 'mangaId', 'score'])
export class Rating {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('tinyint', { name: 'score', width: 1, default: 5 })
  score: number

  @Column('int', { name: 'user_id', unsigned: true })
  userId: number

  @Column('int', { name: 'manga_id', unsigned: true })
  mangaId: number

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

  @ManyToOne(() => Manga, (manga) => manga.ratings, {
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'manga_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_review_manga'
    }
  ])
  manga: Manga

  @ManyToOne(() => User, (users) => users.reviews, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'user_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_review_user'
    }
  ])
  user: User
}
