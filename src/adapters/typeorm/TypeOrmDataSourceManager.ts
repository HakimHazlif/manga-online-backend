import { DataSource, DataSourceOptions } from 'typeorm'

export type DataSourceVariations = DataSource // | prisma's | drizzle's
export interface AppDataSource extends DataSourceVariations {}
export type AppDataSourceOptions = DataSourceOptions // | prisma's | drizzle's

export interface DataSourceManager {
  initialize(config: AppDataSourceOptions): Promise<AppDataSource>
  getDataSource(): AppDataSource
  isReady(): boolean
  close(): Promise<void>
  reset(): void
}

export class TypeOrmDataSourceManager implements DataSourceManager {
  private static instance: TypeOrmDataSourceManager
  private dataSource: DataSource | null = null
  private isInitialized = false

  private constructor() {}

  static getInstance(): TypeOrmDataSourceManager {
    if (!TypeOrmDataSourceManager.instance) {
      TypeOrmDataSourceManager.instance = new TypeOrmDataSourceManager()
    }

    return TypeOrmDataSourceManager.instance
  }

  async initialize(config: DataSourceOptions): Promise<AppDataSource> {
    if (this.isInitialized && this.dataSource) {
      return this.dataSource
    }

    this.dataSource = new DataSource(config)
    await this.dataSource.initialize()
    this.isInitialized = true

    return this.dataSource
  }

  getDataSource(): AppDataSource {
    if (!this.dataSource || !this.isInitialized) {
      throw new Error('DataSource not initailized. Call initialize() first.')
    }

    return this.dataSource
  }

  isReady(): boolean {
    return this.isInitialized && this.dataSource !== null
  }

  async close(): Promise<void> {
    if (this.dataSource && this.isInitialized) {
      await this.dataSource.destroy()

      this.reset()
    }
  }

  reset(): void {
    this.dataSource = null
    this.isInitialized = false
  }
}
