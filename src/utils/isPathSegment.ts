/** True when `segment` names exactly one directory level (no traversal). */
export const isPathSegment = (segment: string) =>
  segment !== '' &&
  segment !== '.' &&
  segment !== '..' &&
  !/[\/\\\0]/.test(segment)
