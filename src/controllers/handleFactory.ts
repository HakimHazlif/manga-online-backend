import { NextFunction, Request, Response } from 'express'
import pool from '../database'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { ResultSetHeader, RowDataPacket } from 'mysql2'

export const getAll =
  (table: string, whereClause: string = '', setByParent: boolean = false) =>
  async (req: Request, res: Response) => {
    const { id } = req.params
    const page = Number(req.query.page)
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0
    const sort = req.query.sort || 'id'
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC'

    const filters = []
    const values = []

    if (id && setByParent) values.push(id) // we don't push into filter here because we have already whereClause in this case
    if (req.query.author && table === 'manga') {
      filters.push('author = ?')
      const authorQuery = req.query.author
      let author = ''

      if (typeof authorQuery === 'string') {
        author = authorQuery
          .split('_')
          .map(
            (name: string) => name.charAt(0).toUpperCase() + name.substring(1)
          )
          .join(' ')
      }

      values.push(author)
    }
    if (req.query.releaseYear && table === 'manga') {
      filters.push('releaseDate = ?')
      values.push(req.query.releaseYear)
    }

    const whereClauses = !whereClause
      ? filters.length > 0
        ? `WHERE ${filters.join('AND ')}`
        : ''
      : filters.length > 0
        ? whereClause + ` AND ${filters.join('AND ')}`
        : whereClause

    console.log(whereClauses)
    console.log(values)

    try {
      const [rows] = await pool.query<RowDataPacket[]>(
        `
          SELECT * FROM ${table}
          ${whereClauses}
          ORDER BY ${sort} ${order}
          LIMIT 20 OFFSET ?;
        `,
        [...values, offset]
      )

      if (!rows || (Array.isArray(rows) && rows.length === 0))
        res.status(404).json({
          status: 'failed',
          message: 'Data not found'
        })

      res.status(200).json({
        status: 'success',
        data: rows,
        page: offset === 0 ? 1 : offset / 20 + 1,
        results: rows?.length || 0
      })
    } catch (error) {
      res.status(500).json({
        status: 'failed',
        message: `Something went wrong: ${error}`
      })
    }
  }

export const getOne =
  (
    table: string,
    whereClause: string,
    childTable: string = '',
    childWhereClause: string = ''
  ) =>
  async (req: Request, res: Response) => {
    const { id } = req.params

    try {
      if (!id)
        res.status(400).json({
          status: 'failed',
          message: 'Missing required parameter: id'
        })

      const [targetRow] = await pool.query<RowDataPacket[]>(
        `
          SELECT * FROM ${table}
          ${whereClause}
          LIMIT 1;
        `,
        [id]
      )

      if (!targetRow || (Array.isArray(targetRow) && targetRow.length === 0))
        res.status(404).json({
          status: 'failed',
          message: 'data not found'
        })

      let data

      if (childTable) {
        const [childrenRows] = await pool.query<RowDataPacket[]>(
          `
            SELECT * FROM ${childTable} 
            ${childWhereClause};
          `,
          [id]
        )

        if (
          !childrenRows ||
          (Array.isArray(childrenRows) && childrenRows.length === 0)
        )
          res.status(404).json({
            status: 'failed',
            message: 'Pages not found'
          })

        data = {
          ...targetRow[0],
          [`${childTable}s`]: childrenRows
        }
      }

      res.status(200).json({
        status: 'success',
        data: data ? data : targetRow[0]
      })
    } catch (error) {
      res.status(500).json({
        status: 'failed',
        message: `Something went wrong: ${error}`
      })
    }
  }

export const addOne =
  (
    table: string,
    childTable: string = '',
    childKey: string = '',
    childColumn: string = ''
  ) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { [childKey]: extracted, ...parentKeys } = req.body

    const keys = Object.keys(parentKeys).join(', ')
    const values = Object.values(parentKeys)
    const placeholders = values.map(() => '?').join(', ')

    try {
      const [result] = await pool.query<ResultSetHeader>(
        `
          INSERT INTO ${table} (${keys})
          VALUES (${placeholders})
        `,
        values
      )

      if (!result.insertId)
        res.status(400).json({
          status: 'failed',
          message: 'Data not added'
        })

      console.log(result.insertId)

      const failedChildrenRows: string[] = []
      const addedChildrenIds: number[] = []

      if (childKey && childTable) {
        for (const row of extracted) {
          const childKeys = Object.keys(row)
          childKeys.push(childColumn)
          const childValues = Object.values(row)
          childValues.push(result.insertId)
          const childPlaceholders = childValues.map(() => '?').join(', ')

          const [childResult] = await pool.query<ResultSetHeader>(
            `
              INSERT INTO ${childTable} (${childKeys.join(', ')})
              VALUES (${childPlaceholders})
            `,
            childValues
          )

          if (!childResult.insertId)
            failedChildrenRows.push(row?.image ?? String(row.slug))
          else addedChildrenIds.push(childResult.insertId)
        }
      }

      if (failedChildrenRows.length > 0)
        res.status(400).json({
          status: 'failed',
          message: `Some ${childKey} were not added: ${failedChildrenRows.join(', ')}`
        })

      res.status(201).json({
        status: 'success',
        newId: result.insertId,
        childrenIds: childKey ? addedChildrenIds : null,
        message: 'Data has added successfully'
      })
    } catch (error) {
      res.status(500).json({
        status: 'failed',
        message: `Something went wrong: ${error}`
      })
    }
  }

export const deleteOne =
  (
    table: string,
    whereClause: string,
    isMiddleware: boolean = false,
    relatedTables: string[] = [],
    relatedColumn: string = ''
  ) =>
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params

    try {
      if (!id)
        res.status(400).json({
          status: 'failed',
          message: 'Missing required parameter: id'
        })

      const [result] = await pool.query<ResultSetHeader>(
        `
          DELETE FROM ${table}
          ${whereClause};
        `,
        [id]
      )

      if (isMiddleware) {
        res.locals.message = `${result.affectedRows} rows from ${table} table`
        return next()
      }

      if (result.affectedRows === 0)
        res.status(404).json({
          status: 'failed',
          message: `data with id ${id} not found`
        })

      const deletePromises = relatedTables.map((table) =>
        pool.query(
          `
            DELETE FROM ${table}
            WHERE ${relatedColumn} = ?
          `,
          [id]
        )
      )
      await Promise.all(deletePromises)

      const extraMessage = res.locals.message
        ? `, and ${res.locals.message} belonging to the ${table} were also deleted`
        : ''

      res.status(200).json({
        status: 'success',
        message: `${table} with id ${id} was deleted successfully${extraMessage}.`
      })
    } catch (error) {
      res.status(500).json({
        status: 'failed',
        message: `Something went wrong: ${error}`
      })
    }
  }
