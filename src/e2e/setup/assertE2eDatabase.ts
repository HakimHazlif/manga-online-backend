type RawClient = { $queryRawUnsafe<T>(sql: string): Promise<T> }

/** Sync check on the environment: use in globalSetup and resetDatabase. */
export function assertE2eEnvironment(): void {
  if (process.env.NODE_ENV !== 'e2e')
    throw new Error(
      `NODE_ENV is "${process.env.NODE_ENV}", expected "e2e". Run tests with npm run test:e2e.`
    )

  const databaseName = new URL(process.env.DATABASE_URL ?? '').pathname.slice(1)

  if (!databaseName.includes('e2e'))
    throw new Error(
      `Database "${databaseName}" does not look like the e2e database. Check .env.e2e.`
    )
}

let verified = false

/** Async check on the database the client is REALLY connected to. */
export async function assertConnectedToE2eDatabase(
  client: RawClient
): Promise<void> {
  if (verified) return

  const [row] = await client.$queryRawUnsafe<{ current_database: string }[]>(
    'SELECT current_database()'
  )

  if (!row.current_database.includes('e2e'))
    throw new Error(
      `Connected to "${row.current_database}", which is not an e2e database. Refusing to truncate tables.`
    )

  verified = true
}
