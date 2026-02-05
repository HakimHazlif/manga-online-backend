import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { IAuthor } from '../../../features/author/author.interface'

@Entity('author', { schema: 'manga_online' })
export class Author implements IAuthor {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'name', length: 255 })
  name: string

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

  @ManyToMany(() => Manga, (Manga) => Manga.authors)
  @JoinTable()
  // @JoinTable({
  //   name: 'author_manga',
  //   joinColumns: [{ name: 'author_id', referencedColumnName: 'id' }],
  //   inverseJoinColumns: [{ name: 'manga_id', referencedColumnName: 'id' }],
  //   schema: 'manga_online'
  // })
  manga: Manga[]
}
