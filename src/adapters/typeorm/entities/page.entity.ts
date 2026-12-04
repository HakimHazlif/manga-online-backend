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
import { Chapter } from './chapter.entity'
import { IPage } from '../../../features/chapter/page/page.interface'

// @Index('fk_page_chapter', ['chapterId'], {})
@Entity('page', { schema: 'manga_online' })
export class Page implements IPage {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id'
  })
  id: string

  @Column('varchar', { name: 'image', nullable: true, length: 250 })
  image: string | null

  @Column('int', { name: 'slug' })
  slug: number

  @Column('tinyint', { name: 'external', width: 1, default: () => "'0'" })
  external: boolean

  @Column('uuid', { name: 'chapter_id' })
  chapterId: string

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

  @ManyToOne(() => Chapter, (chapter) => chapter.pages, {
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'chapter_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_page_chapter'
    }
  ])
  chapter: Chapter
}
