import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn
} from 'typeorm'
import { Chapter } from './chapter.entity'

@Index('fk_page_chapter', ['chapterId'], {})
@Entity('page', { schema: 'manga_online' })
export class Page {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'image', nullable: true, length: 250 })
  image: string | null

  @Column('int', { name: 'slug' })
  slug: number

  @Column('tinyint', { name: 'external', width: 1, default: () => "'0'" })
  external: boolean

  @Column('int', { name: 'chapter_id', unsigned: true })
  chapterId: number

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

  // @ManyToOne(() => Chapter, (chapter) => chapter.pages, {
  //   onDelete: 'CASCADE',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'chapter_id', referencedColumnName: 'id' }])
  // chapter: Chapter
}
