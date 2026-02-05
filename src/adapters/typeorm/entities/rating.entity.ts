import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { User } from './users.entity'
import { IRating } from '../../../features/rating/rating.interface'

@Entity('ratings')
@Check(`score >= 0.5 AND score <= 5`)
@Check(`
    (user_id IS NOT NULL AND ip_address IS NULL)
    OR (user_id IS NULL AND ip_address IS NOT NULL)
  `)
@Index('user_manga_rating_unique', ['userId', 'mangaId'], {
  unique: true,
  where: '"ip_address" IS NULL'
})
@Index('ip_manga_rating_unique', ['ipAddress', 'mangaId'], {
  unique: true,
  where: '"user_id" IS NULL'
})
// @Unique('user_manga_rating_unique', ['userId', 'mangaId', 'score', 'ipAddress'])
export class Rating implements IRating {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column({
    type: 'float',
    name: 'score',
    width: 1,
    default: 5,
    nullable: false
  })
  score: number

  @Column('int', { name: 'user_id', unsigned: true, nullable: true })
  userId: number

  @Column('int', { name: 'manga_id', unsigned: true })
  mangaId: number

  @Column('varchar', {
    name: 'ip_address',
    length: 255,
    nullable: true,
    select: false
  })
  ipAddress: string | null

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

  @ManyToOne(() => Manga, (manga) => manga.ratings, {
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION'
  })
  manga: Manga

  @ManyToOne(() => User, (user) => user.ratings, {
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION'
  })
  user: User
}
