import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { Comment } from './comment.entity'

export enum CommentTypes {
  COMMENT = 'comment',
  REPLY = 'reply'
}

@Entity('comment_images')
export class CommentImage {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('int', { name: 'comment_id', unsigned: true })
  commentId: number

  @Column('varchar', { name: 'image_url' })
  imageUrl: string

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

  @ManyToOne(() => Comment, (comment) => comment.images, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'comment_id' })
  comment: Comment
}
