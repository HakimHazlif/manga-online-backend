import 'dotenv/config'
import app from './app'
import pool from './database'

pool
  .query('SELECT 1')
  .then(() => console.log('✅ Connected to MySQL'))
  .catch(() => console.log('💥 Failed to connect to MySQL'))

console.log('Current environment:', process.env.NODE_ENV)

const port = process.env.PORT || 3000
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`)
})
