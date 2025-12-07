// import {
//   Column,
//   CreateDateColumn,
//   Entity,
//   Index,
//   JoinColumn,
//   ManyToOne,
//   OneToMany,
//   PrimaryGeneratedColumn,
//   UpdateDateColumn
// } from 'typeorm'
// import { User } from './users.entity'
// import { Comment } from './comment.entity'
// import { CommentStatus } from '../types/commentStatus.enum'

// @Entity('reply', { schema: 'manga_online' })
// export class Reply {
//   @PrimaryGeneratedColumn('increment', {
//     type: 'int',
//     name: 'id',
//     unsigned: true
//   })
//   id: number

//   @Column('longtext', { name: 'content' })
//   content: string

//   @Column('int', { name: 'comment_id', unsigned: true })
//   commentId: number

//   @Column('enum', {
//     name: 'status',
//     enum: CommentStatus,
//     default: CommentStatus.active
//   })
//   status: CommentStatus

//   @Column('int', { name: 'user_id', unsigned: true })
//   userId: number

//   @CreateDateColumn({
//     type: 'timestamp',
//     name: 'created_at',
//     insert: false,
//     update: false
//   })
//   createdAt: Date

//   @UpdateDateColumn({
//     type: 'timestamp',
//     name: 'updated_at',
//     insert: false,
//     update: false
//   })
//   updatedAt: Date

//   @ManyToOne(() => User, (user) => user.comments, {
//     onDelete: 'NO ACTION',
//     onUpdate: 'NO ACTION'
//   })
//   @JoinColumn([
//     {
//       name: 'user_id',
//       referencedColumnName: 'id',
//       foreignKeyConstraintName: 'fk_reply_user'
//     }
//   ])
//   user: User

//   @ManyToOne(() => Comment, (comment) => comment.replies, {
//     onDelete: 'CASCADE',
//     onUpdate: 'NO ACTION'
//   })
//   @JoinColumn([
//     {
//       name: 'comment_id',
//       referencedColumnName: 'id',
//       foreignKeyConstraintName: 'fk_reply_comment'
//     }
//   ])
//   comment: Comment
// }
