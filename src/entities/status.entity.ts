import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'

@Entity('status', { schema: 'manga_online' })
export class Status {
  @PrimaryGeneratedColumn('increment', { type: 'int', name: 'id' })
  id: number

  @Column('varchar', { name: 'label', length: 250 })
  label: string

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

  @OneToMany(() => Manga, (manga) => manga.status)
  manga: Manga[]
}
