// import { TypeOrmComposer } from '../adapters/typeorm/TypeOrmComposer'
// import { TypeOrmModule } from '../adapters/typeorm/TypeOrmModule.class'

// describe('TypeORM E2E', () => {
//   let ormModule: TypeOrmModule
//   let composer: TypeOrmComposer

//   beforeAll(async () => {
//     ormModule = TypeOrmModule.create('e2e')

//     // ✅ wait for DB connection
//     await new Promise<void>((resolve) => setTimeout(resolve, 1000))

//     composer = new TypeOrmComposer(ormModule)
//   })

//   afterAll(async () => {
//     await ormModule.close()
//   })

//   describe('TypeOrmModule', () => {
//     describe('getDataSource', () => {
//       it('should return an initialized DataSource', () => {
//         const dataSource = ormModule.getDataSource()

//         expect(dataSource).toBeDefined()
//         expect(dataSource.isInitialized).toBe(true)
//       })
//     })

//     describe('getRepoRegistry', () => {
//       it('should return registry with all repositories', () => {
//         const registry = ormModule.getRepoRegistry()

//         const expectedKeys = [
//           'Author',
//           'Manga',
//           'Chapter',
//           'Page',
//           'Category',
//           'Permission',
//           'Role',
//           'PermissionRole',
//           'Comictype',
//           'Comment',
//           'Reaction',
//           'CommentImage',
//           'Post',
//           'Bookmark',
//           'Favorite',
//           'Rating',
//           'User'
//         ]

//         expectedKeys.forEach((key) => {
//           expect(registry).toHaveProperty(key)
//         })
//       })
//     })

//     describe('sqlQuery', () => {
//       it('should execute raw SQL query', async () => {
//         const result = await ormModule.sqlQuery('SELECT 1 + 1 AS result')

//         expect(result).toBeDefined()
//         expect(result[0].result).toBe('2')
//       })

//       it('should execute parameterized query', async () => {
//         const result = await ormModule.sqlQuery(
//           'SELECT ? + ? AS result',
//           [2, 3]
//         )

//         expect(result[0].result).toBe('5')
//       })

//       it('should throw on invalid SQL', async () => {
//         await expect(
//           ormModule.sqlQuery('SELECT * FROM nonexistent_table')
//         ).rejects.toThrow()
//       })
//     })
//   })

//   describe('RepositoryAdapter E2E', () => {
//     let mangaRepo: any

//     beforeAll(() => {
//       mangaRepo = ormModule.getRepoRegistry().Manga
//     })

//     describe('create and find', () => {
//       let createdMangaId: number

//       it('should create a manga', async () => {
//         const manga = await mangaRepo.createOne({
//           name: 'E2E Test Manga',
//           slug: `e2e-test-manga-${Date.now()}`,
//           statusId: 1,
//           userId: 1
//         })

//         expect(manga).toBeDefined()
//         expect(manga.id).toBeDefined()
//         expect(manga.name).toBe('E2E Test Manga')

//         createdMangaId = manga.id
//       })

//       it('should find created manga by id', async () => {
//         const manga = await mangaRepo.findOneById(createdMangaId)

//         expect(manga).toBeDefined()
//         expect(manga.id).toBe(createdMangaId)
//       })

//       it('should findAndCount with filter', async () => {
//         const [results, count] = await mangaRepo.findAndCount({
//           where: { id: createdMangaId }
//         })

//         expect(count).toBeGreaterThanOrEqual(1)
//         expect(results[0].id).toBe(createdMangaId)
//       })

//       it('should find by where condition', async () => {
//         const manga = await mangaRepo.findOneBy({ id: createdMangaId })

//         expect(manga).toBeDefined()
//         expect(manga.id).toBe(createdMangaId)
//       })

//       it('should update manga', async () => {
//         const updated = await mangaRepo.findOneAndUpdate(
//           { where: { id: createdMangaId } },
//           { name: 'E2E Updated Manga' }
//         )

//         expect(updated).toBeDefined()
//         expect(updated.name).toBe('E2E Updated Manga')
//       })

//       it('should increment manga views', async () => {
//         const result = await mangaRepo.increment(
//           { id: createdMangaId },
//           'views',
//           1
//         )

//         expect(result.affected).toBe(1)
//       })

//       it('should delete manga', async () => {
//         const result = await mangaRepo.delete({ id: createdMangaId })

//         expect(result.affected).toBe(1)
//       })

//       it('should return null after deletion', async () => {
//         const manga = await mangaRepo.findOneById(createdMangaId)

//         expect(manga).toBeNull()
//       })
//     })

//     describe('find with options', () => {
//       it('should apply pagination', async () => {
//         const [results] = await mangaRepo.findAndCount({
//           skip: 0,
//           take: 5
//         })

//         expect(results.length).toBeLessThanOrEqual(5)
//       })

//       it('should apply orderBy', async () => {
//         const [results] = await mangaRepo.findAndCount({
//           orderBy: { id: 'ASC' },
//           take: 5
//         })

//         if (results.length > 1) {
//           expect(results[0].id).toBeLessThan(results[1].id)
//         }
//       })
//     })
//   })

//   describe('TypeOrmComposer E2E', () => {
//     it('should createModule and return working service and controller', async () => {
//       const { service, controller, repository } = composer.createModule(
//         'Category',
//         (await import('../features/category/category.service')).CategoryService,
//         (await import('../features/category/category.controller'))
//           .CategoryController
//       )

//       expect(service).toBeDefined()
//       expect(controller).toBeDefined()
//       expect(repository).toBeDefined()
//     })

//     it('should createService and return working service', async () => {
//       const service = composer.createService(
//         'Category',
//         (await import('../features/category/category.service')).CategoryService
//       )

//       expect(service).toBeDefined()
//     })
//   })

//   describe('Filter E2E', () => {
//     it('should apply Filter conditions through repository', async () => {
//       const { QueriesFilter } = await import('../utils/queriesFilter.class')
//       const { FindOptionsBuilder } =
//         await import('../core/builders/FindOptionsBuilder')

//       const whereCondition = new QueriesFilter().giveWhere({
//         name: '[like]%Manga%'
//       })

//       const query = FindOptionsBuilder.create()
//         .where(whereCondition)
//         .skip(0)
//         .take(10)
//         .build()

//       const [results, count] = await ormModule
//         .getRepoRegistry()
//         .Manga.findAndCount(query)

//       expect(Array.isArray(results)).toBe(true)
//       expect(typeof count).toBe('number')
//     })
//   })
// })
