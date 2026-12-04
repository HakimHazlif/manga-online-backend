/**
 * Escapes the characters that have a meaning inside a LIKE / ILIKE pattern
 * (`\`, `%` and `_`), so user input is always matched literally.
 */

export const escapeLike = (value: string): string =>
  value.replace(/[\\%_]/g, '\\$&')
