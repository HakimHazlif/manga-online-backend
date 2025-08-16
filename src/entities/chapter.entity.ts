import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { Page } from './page.entity'

@Index('fk_chapter_manga', ['mangaId'], {})
@Index('fk_chapter_users', ['userId'], {})
@Entity('chapter', { schema: 'manga_online' })
export class Chapter {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'slug', nullable: true, length: 250 })
  slug: string | null

  @Column('varchar', { name: 'name', nullable: true, length: 250 })
  name: string | null

  @Column('varchar', { name: 'number', length: 250 })
  number: string

  @Column('int', { name: 'volume', nullable: true })
  volume: number | null

  @Column('int', {
    name: 'reviews_count',
    nullable: true,
    default: () => "'0'"
  })
  reviewsCount: number | null

  @Column('int', { name: 'views', nullable: true, default: () => "'0'" })
  views: number | null

  @Column('int', { name: 'manga_id', unsigned: true })
  mangaId: number

  @Column('int', { name: 'user_id', unsigned: true, default: () => "'1'" })
  userId: number

  @Column('datetime', {
    name: 'created_at',
    default: () => 'CURRENT_TIMESTAMP'
  })
  createdAt: Date

  @Column('datetime', {
    name: 'updated_at',
    default: () => 'CURRENT_TIMESTAMP'
  })
  updatedAt: Date

  @ManyToOne(() => Manga, (manga) => manga.chapters, {
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([{ name: 'manga_id', referencedColumnName: 'id' }])
  manga: Manga

  // @ManyToOne(() => Users, (users) => users.chapters, {
  //   onDelete: 'NO ACTION',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  // user: Users

  @OneToMany(() => Page, (page) => page.chapter, { cascade: true })
  pages: Page[]
}
