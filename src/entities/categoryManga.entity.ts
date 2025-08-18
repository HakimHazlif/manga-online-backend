import { Column, Entity, Index, Unique } from 'typeorm'

// @Unique(['manga_id', 'category_id'])
@Index('unique_manga_category', ['mangaId', 'categoryId'], {
  unique: true
})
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
