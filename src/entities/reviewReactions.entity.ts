import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { Reviews } from './reviews.entity'
import { Users } from './users.entity'
import { ReactionTypes } from '../types/review-comment.type'

@Index('fk_user_review_reaction', ['userId'], {})
@Index('fk_review_reaction', ['reviewId'], {})
@Entity('review_reactions', { schema: 'manga_online' })
export class ReviewReactions {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('int', { name: 'user_id', unsigned: true })
  userId: number

  @Column('int', { name: 'review_id', nullable: true, unsigned: true })
  reviewId: number | null

  @Column('enum', {
    name: 'reaction_type',
    enum: ReactionTypes,
    default: ReactionTypes.like
  })
  reactionType: ReactionTypes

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

  // @ManyToOne(() => Reviews, (reviews) => reviews.reviewReactions, {
  //   onDelete: 'CASCADE',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'review_id', referencedColumnName: 'id' }])
  // review: Reviews

  // @ManyToOne(() => Users, (users) => users.reviewReactions, {
  //   onDelete: 'NO ACTION',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  // user: Users
}
