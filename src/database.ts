import mysql from 'mysql2/promise'
import 'dotenv/config'

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE
})

export default pool

// type Manga = {
//   id: number
//   name: string
//   slug: string
//   status_id: number | null
//   author: string | null
//   otherNames: string | null
//   releaseDate: string | null
//   summary: string | null
//   cover: number | null
//   hot: number | null
//   caution: number
//   views: number
//   bulkStatus: string | null
//   artist: string | null
//   type_id: number | null
//   user_id: number
//   created_at: string
//   updated_at: string
// }

// export async function getPool(): Promise<Manga[] | undefined> {
//   const [result] = await pool.query('SELECT * FROM manga WHERE id < 10')
//   console.log(result)
//   return result as Manga[] | undefined
// }

// export async function getOne(id: number): Promise<Manga | undefined> {
//   const [result] = await pool.query<RowDataPacket[]>(
//     `
//     SELECT *
//     FROM manga
//     WHERE id = ?
//     `,
//     [id]
//   )

//   return result[0] as Manga | undefined
// }

// type NotifSettings = {
//   userId: number
//   manga?: number
//   post?: number
//   chapter?: number
// }
// export async function createNotif({
//   userId,
//   manga,
//   post,
//   chapter
// }: NotifSettings): Promise<Manga | undefined | ResultSetHeader> {
//   const [result] = await pool.query<ResultSetHeader>(
//     `
//     INSERT INTO notif_settings (user_id, manga, post, chapter)
//     VALUES (?, ?, ?, ?)
//     `,
//     [userId, manga, post, chapter]
//   )

//   console.log('Inserted:', result)
//   // if the table hase a primary key, it will return the inserted id so we can return it by this script
//   /*
//   const insertId = result[0].insertId
//   const data = await getOne(insertId)
//   return data
//   */

//   if (result.affectedRows === 1) return getOne(userId)

//   return result
// }
