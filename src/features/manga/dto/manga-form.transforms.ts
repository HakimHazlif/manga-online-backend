import { TransformFnParams } from 'class-transformer'

/** multipart/form-data sends every value as a string. */
export const toBoolean = ({ value }: TransformFnParams) => {
  if (value === 'true') return true
  if (value === 'false') return false
  return value
}

/** An empty form field means "no value". */
export const emptyToNull = ({ value }: TransformFnParams) =>
  typeof value === 'string' && value.trim() === '' ? null : value

/**
 * `categoryIds` arrives as an array (JSON), a JSON-encoded array or a single
 * id (multipart). An empty string means "no categories".
 */
export const toIdList = ({ value }: TransformFnParams) => {
  if (value === '') return []
  if (typeof value !== 'string') return value

  if (value.trim().startsWith('[')) {
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }

  return [value]
}
