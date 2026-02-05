import { DataSource, DataSourceOptions } from 'typeorm'

export class TypeOrmDataSourceManager {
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

  initialize(config: DataSourceOptions): DataSource {
    if (this.isInitialized && this.dataSource) {
      return this.dataSource
    }

    this.dataSource = new DataSource(config)
    this.dataSource
      .initialize()
      .then(() => console.log('✅ Connected to MySQL'))
      .catch((err) => console.log('💥 Failed to connect to MySQL', err))

    this.isInitialized = true

    return this.dataSource
  }

  getDataSource(): DataSource {
    if (!this.dataSource || !this.isInitialized) {
      throw new Error('DataSource not initailized. Call initialize() first.')
    }

    return this.dataSource
  }

  isReady(): boolean {
    return !!this.isInitialized && !!this.dataSource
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
