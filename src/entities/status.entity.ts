import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { Manga } from './manga.entity'

@Entity('status', { schema: 'manga_online' })
export class Status {
  @PrimaryGeneratedColumn('increment', { type: 'int', name: 'id' })
  id: number

  @Column('varchar', { name: 'label', length: 250 })
  label: string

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

  // @OneToMany(() => Manga, (manga) => manga.status)
  // manga: Manga[]
}
