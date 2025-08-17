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
import { Comments } from './comments.entity'
import { Users } from './users.entity'
import { ReactionTypes } from '../types/review-comment.type'

@Index('fk_user_comment_reaction', ['userId'], {})
@Index('fk_comment_reaction', ['commentId'], {})
@Entity('comment_reactions', { schema: 'manga_online' })
export class CommentReactions {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('int', { name: 'user_id', unsigned: true })
  userId: number

  @Column('int', { name: 'comment_id', nullable: true, unsigned: true })
  commentId: number | null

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

  // @ManyToOne(() => Comments, (comments) => comments.commentReactions, {
  //   onDelete: 'CASCADE',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'comment_id', referencedColumnName: 'id' }])
  // comment: Comments

  // @ManyToOne(() => Users, (users) => users.commentReactions, {
  //   onDelete: 'NO ACTION',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  // user: Users
}
