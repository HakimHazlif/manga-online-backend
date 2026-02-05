import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { ICategory } from '../../../features/category/category.interface'

@Unique(['name'])
@Unique(['slug'])
@Entity('category', { schema: 'manga_online' })
export class Category implements ICategory {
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

  @ManyToMany(() => Manga, (manga) => manga.categories)
  @JoinTable({
    name: 'category_manga',
    joinColumns: [{ name: 'category_id', referencedColumnName: 'id' }],
    inverseJoinColumns: [{ name: 'manga_id', referencedColumnName: 'id' }],
    schema: 'manga_online'
  })
  manga: Manga[]
}
