export function enumTransform<T extends string>(
  mapping: Record<string, T>,
  fallback: T,
  label: string
) {
  const unknown = new Map<string, number>()

  const transform = (value: unknown): T => {
    const key = String(value)

    if (Object.prototype.hasOwnProperty.call(mapping, key)) return mapping[key]

    unknown.set(key, (unknown.get(key) ?? 0) + 1)
    return fallback
  }

  const report = (): void => {
    if (unknown.size === 0) return

    console.warn(
      `⚠️  ${label}: unknown values were mapped to "${fallback}":`,
      Object.fromEntries(unknown)
    )
  }

  return { transform, report }
}
