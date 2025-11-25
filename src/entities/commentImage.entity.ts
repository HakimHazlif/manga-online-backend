import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'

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

  @Column('enum', {
    name: 'comment_type',
    enum: CommentTypes,
    default: CommentTypes.COMMENT
  })
  commentType: CommentTypes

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
}
