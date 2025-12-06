import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { User } from './users.entity'
import { Reply } from './reply.entity'
import { CommentableTypes } from '../types/commentableTypes.enum'
import { CommentStatus } from '../types/commentStatus.enum'
import { CommentImage } from './commentImage.entity'

@Entity('comment', { schema: 'manga_online' })
export class Comment {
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
    default: CommentableTypes.manga
  })
  commentableType: CommentableTypes

  @Column('int', { name: 'commentable_id' })
  commentableId: number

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

  @ManyToOne(() => User, (user) => user.comments, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'user_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_comment_user'
    }
  ])
  user: User

  @OneToMany(() => Reply, (reply) => reply.comment)
  replies: Reply[]

  @OneToMany(() => CommentImage, (commentImage) => commentImage.comment, {
    cascade: true
  })
  images: CommentImage[]
}
