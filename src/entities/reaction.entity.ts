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
import { User } from './users.entity'
import { ReactionTypes } from '../types/review-comment.type'

@Entity('reactions', { schema: 'manga_online' })
export class Reaction {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('int', { name: 'user_id', unsigned: true })
  userId: number

  @Column('enum', {
    name: 'commentable_type',
    enum: ['comments', 'replies'],
    default: 'comments'
  })
  commentableType: 'comments' | 'replies'

  @Column('int', { name: 'commentable_id', unsigned: true })
  commentableId: number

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

  @ManyToOne(() => User, (user) => user.reactions, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'user_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_user_reaction'
    }
  ])
  user: User
}
