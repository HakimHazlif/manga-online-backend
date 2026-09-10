import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { User } from './users.entity'
import { IPost } from '../../../features/post/post.interface'

@Entity('posts', { schema: 'manga_online' })
export class Post implements IPost {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id'
  })
  id: string

  @Column('uuid', { name: 'user_id' })
  userId: string

  @Column('varchar', { name: 'title', length: 255 })
  title: string

  @Column('tinyint', { name: 'status', width: 1, default: 0 })
  status: number

  @Column('longtext', { name: 'content' })
  content: string

  @Column('uuid', { name: 'manga_id', nullable: true })
  mangaId: string | null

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

  @ManyToOne(() => User, (user) => user.posts, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'user_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_posts_user'
    }
  ])
  user: User
}
