import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { Manga } from './manga.entity'
import { IStatus } from '../../../features/status/status.interface'

@Entity('status', { schema: 'manga_online' })
export class Status implements IStatus {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string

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
