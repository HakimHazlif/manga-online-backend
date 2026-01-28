import 'dotenv/config'
import { server } from './app'
import { AppDataSource } from './config/db'
import { configController } from './config/instances'
import TestDataSource from './config/db-e2e'

const DataSource =
  configController.nodeEnv === 'e2e' ? TestDataSource : AppDataSource

DataSource.initialize()
  .then(() => console.log('✅ Connected to MySQL'))
  .catch((err) => console.log('💥 Failed to connect to MySQL', err))

console.log('Current environment:', configController.nodeEnv)

const port = configController.port || 3000
server.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`)
})
