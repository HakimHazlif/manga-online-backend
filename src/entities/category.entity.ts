import {
  Column,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn
} from 'typeorm'
import { Manga } from './manga.entity'

@Entity('category', { schema: 'manga_online' })
export class Category {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'name', length: 50 })
  name: string

  @Column('varchar', { name: 'slug', length: 50 })
  slug: string

  @Column('timestamp', {
    name: 'created_at',
    default: () => 'CURRENT_TIMESTAMP'
  })
  createdAt: Date

  @Column('timestamp', {
    name: 'updated_at',
    default: () => 'CURRENT_TIMESTAMP'
  })
  updatedAt: Date

  // @ManyToMany(() => Manga, (manga) => manga.categories)
  // @JoinTable({
  //   name: 'category_manga',
  //   joinColumns: [{ name: 'category_id', referencedColumnName: 'id' }],
  //   inverseJoinColumns: [{ name: 'manga_id', referencedColumnName: 'id' }],
  //   schema: 'manga_online'
  // })
  // manga: Manga[]
}
