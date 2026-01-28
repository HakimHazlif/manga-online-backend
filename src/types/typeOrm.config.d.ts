export interface TypeOrmConfig<TEntity> extends RepositoryConfig {
  findManyOptions: FindManyOptions<TEntity>
  findOneOptions: FindOneOptions<TEntity>
  whereOptions: FindOptionsWhere<TEntity>
  deleteResult: DeleteResult
  updateResult: UpdateResult
  deepPartial: DeepPartial<TEntity>
  objectId: ObjectId
  findOptionsSelect: FindOptionsSelect<TEntity>
}
