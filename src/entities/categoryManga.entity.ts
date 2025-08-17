import { Column, Entity, Unique } from 'typeorm'

@Unique(['manga_id', 'category_id'])
@Entity()
export class categoryManga {
  @Column({
    name: 'manga_id',
    type: 'int',
    unsigned: true,
    primary: true
  })
  mangaId: number

  @Column({
    name: 'category_id',
    type: 'int',
    unsigned: true,
    primary: true
  })
  categoryId: number
}
