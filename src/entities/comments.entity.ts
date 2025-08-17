import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { CommentLikes } from './commentLikes.entity'
import { CommentReactions } from './commentReactions.entity'
import { Users } from './users.entity'
import { CommentableTypes, CommentStatus } from '../types/review-comment.type'

@Index('fk_comment_user', ['userId'], {})
@Entity('comments', { schema: 'manga_online' })
export class Comments {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('longtext', { name: 'content' })
  content: string

  @Column('enum', {
    name: 'commentable_type',
    enum: CommentableTypes,
    default: CommentableTypes.reviews
  })
  commentableType: CommentableTypes

  @Column('int', { name: 'commentable_id', nullable: true, unsigned: true })
  commentableId: number | null

  @Column('int', { name: 'parent_id', nullable: true, unsigned: true })
  parentId: number | null

  @Column('tinyint', {
    name: 'has_spoiler',
    nullable: true,
    width: 1,
    default: () => "'0'"
  })
  hasSpoiler: boolean | null

  @Column('enum', {
    name: 'status',
    enum: CommentStatus,
    default: CommentStatus.active
  })
  status: CommentStatus

  @Column('int', { name: 'user_id', unsigned: true })
  userId: number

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

  // @OneToMany(() => CommentLikes, (commentLikes) => commentLikes.comment)
  // commentLikes: CommentLikes[]

  // @OneToMany(
  //   () => CommentReactions,
  //   (commentReactions) => commentReactions.comment
  // )
  // commentReactions: CommentReactions[]

  // @ManyToOne(() => Users, (users) => users.comments, {
  //   onDelete: 'NO ACTION',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  // user: Users
}
