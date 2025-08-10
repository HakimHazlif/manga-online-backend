import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { AuthorManga } from './authorManga.entity'

@Entity('author', { schema: 'manga_online' })
export class Author {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'name', length: 255 })
  name: string

  @Column('timestamp', { name: 'created_at', nullable: true })
  createdAt: Date | null

  @Column('timestamp', { name: 'updated_at', nullable: true })
  updatedAt: Date | null

  // @OneToMany(() => AuthorManga, (authorManga) => authorManga.author)
  // authorMangas: AuthorManga[]
}
