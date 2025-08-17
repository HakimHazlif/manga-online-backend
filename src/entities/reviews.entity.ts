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
import { ReviewReactions } from './reviewReactions.entity'
import { Manga } from './manga.entity'
import { Users } from './users.entity'
import { CommentStatus } from '../types/review-comment.type'

@Index('fk_review_user', ['userId'], {})
@Index('fk_review_manga', ['mangaId'], {})
@Entity('reviews', { schema: 'manga_online' })
export class Reviews {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('longtext', { name: 'review', nullable: true })
  review: string | null

  @Column('tinyint', { name: 'rating', nullable: true, width: 1 })
  rating: boolean | null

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

  @Column('int', { name: 'manga_id', unsigned: true })
  mangaId: number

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

  // @OneToMany(() => ReviewReactions, (reviewReactions) => reviewReactions.review)
  // reviewReactions: ReviewReactions[]

  // @ManyToOne(() => Manga, (manga) => manga.reviews, {
  //   onDelete: 'CASCADE',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'manga_id', referencedColumnName: 'id' }])
  // manga: Manga

  // @ManyToOne(() => Users, (users) => users.reviews, {
  //   onDelete: 'NO ACTION',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  // user: Users
}
