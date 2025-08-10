import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { Manga } from './manga.entity'

@Entity('comictype', { schema: 'manga_online' })
export class Comictype {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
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

  // @OneToMany(() => Manga, (manga) => manga.type)
  // manga: Manga[]
}
