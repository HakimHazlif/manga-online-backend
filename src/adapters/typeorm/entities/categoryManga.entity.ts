import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique
} from 'typeorm'
import { Manga } from './manga.entity'
import { Category } from './category.entity'
import { ICategoryManga } from '../../../features/category/categoryManga.interface'

// @Unique(['manga_id', 'category_id'])
@Index('unique_manga_category', ['mangaId', 'categoryId'], {
  unique: true
})
@Entity()
export class CategoryManga implements ICategoryManga {
  @PrimaryColumn({ name: 'manga_id', type: 'int', unsigned: true })
  mangaId: number

  @PrimaryColumn({ name: 'category_id', type: 'int', unsigned: true })
  categoryId: number

  @ManyToOne(() => Manga, (manga) => manga.categories, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'manga_id', referencedColumnName: 'id' })
  manga: Manga

  @ManyToOne(() => Category, (category) => category.manga, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'category_id', referencedColumnName: 'id' })
  category: Category
}
