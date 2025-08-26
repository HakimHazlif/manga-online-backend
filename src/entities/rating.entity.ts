import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { User } from './users.entity'
import { CommentStatus } from '../types/review-comment.type'

@Entity('ratings', { schema: 'manga_online' })
@Check(`'rating' >= 1 AND 'rating' <= 10`)
// @Check(
//   `(review IS NOT NULL AND rating IS NULL) OR (review IS NULL AND rating IS NOT NULL) OR (review IS NOT NULL AND rating IS NOT NULL)`
// )
export class Rating {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  // @Column('longtext', { name: 'review', nullable: true })
  // review: string | null

  @Column('tinyint', { name: 'rating', width: 1, default: 10 })
  rating: boolean

  // @Column('tinyint', {
  //   name: 'has_spoiler',
  //   nullable: true,
  //   width: 1,
  //   default: () => "'0'"
  // })
  // hasSpoiler: boolean | null

  // @Column('enum', {
  //   name: 'status',
  //   enum: CommentStatus,
  //   default: CommentStatus.active
  // })
  // status: CommentStatus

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

  // @OneToMany(() => ReviewReactions, (reviewReactions) => reviewReactions.review)
  // reviewReactions: ReviewReactions[]

  @ManyToOne(() => Manga, (manga) => manga.reviews, {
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
