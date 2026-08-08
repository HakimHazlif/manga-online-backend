import { randomUUID } from 'crypto'
import { ModelMap } from './migrate'
import { Connection, RowDataPacket } from 'mysql2/promise'

export async function migrateModel<TCreate = any>({
  mysql,
  create,
  modelMap,
  tableName,
  fields
}: {
  mysql: Connection
  create: (args: { data: TCreate }) => Promise<unknown>
  modelMap?: ModelMap
  tableName: string
  fields: Record<string, { field: string; foreignMap?: ModelMap }>
}): Promise<void> {
  console.log(`Migrating ${tableName}...`)

  // This bad practice is only exclusive to be executed out of production
  const [model] = await mysql.query<RowDataPacket[]>(
    `
    SELECT ${Object.keys(fields).join(', ')}
    FROM ${tableName}
    `
  )

  for (const row of model) {
    const data: Record<string, unknown> = {}

    const newId = randomUUID()
    for (const [col, { field, foreignMap }] of Object.entries(fields)) {
      if (field === 'id') {
        data.id = newId
      }

      if (foreignMap) {
        if (row[col] == null) {
          data[field] = null
          continue
        }

        const foreignKey = foreignMap.get(row[col])

        if (!foreignKey) {
          throw new Error(
            `${tableName} ${row.id}: ${row[col]} was not migrated`
          )
        }

        data[field] = foreignKey
      } else data[field] = row[col]
    }

    await create({
      data: data as TCreate
    })

    // IMPORTANT
    // old mysql id -> postgres uuid

    modelMap && 'id' in fields && modelMap.set(row.id, newId)
  }

  console.log(`${tableName} migrated: ${model.length}`)
}
