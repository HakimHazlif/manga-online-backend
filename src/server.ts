import 'dotenv/config'
import app from './app'
import pool from './database'

// pool
//   .query(
//     `
//     SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION';
//     SELECT 1;
//     `
//   )
//   .then(() => console.log('✅ Connected to MySQL'))
//   .catch(() => console.log('💥 Failed to connect to MySQL'))

pool
  .getConnection()
  .then(async (conn) => {
    // Enable strict SQL mode to enforce data integrity by preventing
    await conn.query(
      "SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION';"
    )
    console.log('✅ SQL mode set to STRICT_TRANS_TABLES')

    await conn.query('SELECT 1')
    console.log('✅ Connected to MySQL')

    conn.release()
  })
  .catch(() => console.log('💥 Failed to connect to MySQL'))

console.log('Current environment:', process.env.NODE_ENV)

const port = process.env.PORT || 3000
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`)
})
