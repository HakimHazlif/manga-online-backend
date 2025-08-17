import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm'
import { Author } from './author.entity'
import { Manga } from './manga.entity'

@Index('fk_author_manga', ['authorId'], {})
@Index('fk_manga_author', ['mangaId'], {})
@Entity('author_manga', { schema: 'manga_online' })
export class AuthorManga {
  @Column('int', { primary: true, name: 'manga_id', unsigned: true })
  mangaId: number

  @Column('int', { primary: true, name: 'author_id', unsigned: true })
  authorId: number

  @Column('tinyint', {
    primary: true,
    name: 'type',
    width: 1,
    default: () => "'1'"
  })
  type: boolean

  @ManyToOne(() => Author, (author) => author.authorManga, {
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([{ name: 'author_id', referencedColumnName: 'id' }])
  author: Author

  // @ManyToOne(() => Manga, (manga) => manga.authorManga, {
  //   onDelete: 'CASCADE',
  //   onUpdate: 'NO ACTION'
  // })
  // @JoinColumn([{ name: 'manga_id', referencedColumnName: 'id' }])
  // manga: Manga
}
