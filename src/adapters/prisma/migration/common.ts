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
  create: (args: { data: TCreate[] }) => Promise<unknown>
  modelMap?: ModelMap
  tableName: string
  fields: Record<
    string,
    {
      field: string
      foreignMap?: ModelMap
      transform?: (v: unknown) => unknown
    }
  >
}): Promise<void> {
  console.log(`Migrating ${tableName}...`)

  // This bad practice is only exclusive to be executed out of production
  const [model] = await mysql.query<RowDataPacket[]>(
    `
    SELECT ${Object.keys(fields).join(', ')}
    FROM ${tableName}
    `
  )

  const BATCH_SIZE = 2000
  let batch: TCreate[] = []

  for (const row of model) {
    const data: Record<string, unknown> = {}

    const newId = randomUUID()
    for (const [col, { field, foreignMap, transform }] of Object.entries(
      fields
    )) {
      if (field === 'id') {
        data.id = newId
        continue
      }

      if (foreignMap) {
        if (row[col] == null) {
          data[field] = null
          continue
        }

        const foreignKey = foreignMap.get(row[col])

        if (!foreignKey) {
          throw new Error(
            `${tableName} ${row?.id ?? ''} was not migrated.\n${col} with value ${row[col]} has been failed`
          )
        }

        data[field] = foreignKey
      } else if (transform) data[field] = transform(row[col])
      else data[field] = row[col]
    }

    // IMPORTANT
    // old mysql id -> postgres uuid
    modelMap && 'id' in fields && modelMap.set(row.id, newId)
    batch.push(data as TCreate)

    if (batch.length >= BATCH_SIZE) {
      await create({
        data: batch
      })
      batch = [] // Clear array for garbage collection
    }
  }

  if (batch.length > 0) {
    await create({ data: batch })
  }

  console.log(`${tableName} migrated: ${model.length}`)
}
