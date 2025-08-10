import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn
} from 'typeorm'
import { Reviews } from './reviews.entity'
import { Users } from './users.entity'
import { ReactionTypes } from '../types/review-comment.type'

@Index('fk_user_review_reaction', ['userId'], {})
@Index('fk_review_reaction', ['reviewId'], {})
@Entity('review_reactions', { schema: 'manga_online' })
export class ReviewReactions {
  @PrimaryGeneratedColumn('increment', { type: 'int', name: 'id', unsigned: true })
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
