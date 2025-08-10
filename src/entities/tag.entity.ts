import { Column, Entity, ManyToMany } from 'typeorm'
import { Manga } from './manga.entity'

@Entity('tag', { schema: 'manga_online' })
export class Tag {
  @Column('varchar', { primary: true, name: 'id', length: 50 })
  id: string

  @Column('varchar', { name: 'name', length: 50 })
  name: string

  @Column('varchar', { name: 'slug', length: 255 })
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

  // @ManyToMany(() => Manga, (manga) => manga.tags)
  // manga: Manga[]
}
