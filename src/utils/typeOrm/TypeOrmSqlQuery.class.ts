import { AppDataSource } from '../../config/db'

export class TypeOrmSqlQuery {
  async execute(query: string, parameters?: any[]): Promise<any> {
    return await AppDataSource.query(query, parameters)
  }
}
