import 'dotenv/config'
import app from './app'
import AppDataSource from './config/db'

AppDataSource.initialize()
  .then(() => console.log('✅ Connected to MySQL'))
  .catch((err) => console.log('💥 Failed to connect to MySQL', err))

console.log('Current environment:', process.env.NODE_ENV)

const port = process.env.PORT || 3000
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`)
})
