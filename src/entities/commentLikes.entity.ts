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

@Index('fk_user_comment_like', ['userId'], {})
@Index('fk_comment_like', ['commentId'], {})
@Entity('comment_likes', { schema: 'manga_online' })
export class CommentLikes {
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

  // @ManyToOne(() => Comments, (comments) => comments.commentLikes, {
  //   onDelete: 'CASCADE',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'comment_id', referencedColumnName: 'id' }])
  // comment: Comments

  // @ManyToOne(() => Users, (users) => users.commentLikes, {
  //   onDelete: 'NO ACTION',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  // user: Users
}
