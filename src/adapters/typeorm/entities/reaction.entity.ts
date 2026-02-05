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
import { ReactionTypes } from '../../../features/reaction/enums/ReactionType'
import { Comment } from './comment.entity'

@Entity('reaction', { schema: 'manga_online' })
@Index('user_comment__unique', ['userId', 'commentId'], {
  unique: true
})
export class Reaction implements Reaction {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('int', { name: 'user_id', unsigned: true })
  userId: number

  @Column('int', { name: 'comment_id', unsigned: true })
  commentId: number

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

  @ManyToOne(() => Comment, (comment) => comment.reactions, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'comment_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_comment_reaction'
    }
  ])
  comment: Comment
}
