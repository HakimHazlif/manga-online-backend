import 'dotenv/config'
import app from './app'
import AppDataSource from './config/db'
import { configController } from './config/instances'

AppDataSource.initialize()
  .then(() => console.log('✅ Connected to MySQL'))
  .catch((err) => console.log('💥 Failed to connect to MySQL', err))

console.log('Current environment:', configController.nodeEnv)

const port = configController.port || 3000
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`)
})
