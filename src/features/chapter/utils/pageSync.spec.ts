import { IPage } from '../page/page.interface'
import { planPageSync } from './pageSync'

const page = (id: string, slug: number, external = false) => ({
  id,
  slug,
  image: `${id}.webp`,
  external
})

const existing = [page('a', 1), page('b', 2), page('c', 3)]

describe('planPageSync', () => {
  it('plans nothing for an unchanged order', () => {
    const plan = planPageSync(
      existing,
      [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      0
    )

    expect(plan).toEqual({ removed: [], moved: [], added: [] })
  })

  it('renumbers a reorder to 1..n', () => {
    const plan = planPageSync(
      existing,
      [{ id: 'c' }, { id: 'a' }, { id: 'b' }],
      0
    )

    expect(plan.moved).toEqual([
      { id: 'c', slug: 1 },
      { id: 'a', slug: 2 },
      { id: 'b', slug: 3 }
    ])
  })

  it('removes the pages missing from the order and closes the gap', () => {
    const plan = planPageSync(existing, [{ id: 'a' }, { id: 'c' }], 0)

    expect(plan.removed.map((p) => p.id)).toEqual(['b'])
    expect(plan.moved).toEqual([{ id: 'c', slug: 2 }])
  })

  it('places new uploads at their position in the order', () => {
    const plan = planPageSync(
      existing,
      [{ upload: 1 }, { id: 'a' }, { id: 'b' }, { id: 'c' }, { upload: 0 }],
      2
    )

    expect(plan.added).toEqual([
      { upload: 1, slug: 1 },
      { upload: 0, slug: 5 }
    ])
    expect(plan.moved.map((m) => m.slug)).toEqual([2, 3, 4])
  })

  it('handles removing, reordering and adding together', () => {
    const plan = planPageSync(existing, [{ id: 'c' }, { upload: 0 }], 1)

    expect(plan.removed.map((p) => p.id).sort()).toEqual(['a', 'b'])
    expect(plan.moved).toEqual([{ id: 'c', slug: 1 }])
    expect(plan.added).toEqual([{ upload: 0, slug: 2 }])
  })

  it.each([
    ['a page of another chapter', [{ id: 'z' }], 0],
    ['a duplicated page id', [{ id: 'a' }, { id: 'a' }], 0],
    ['an upload index out of range', [{ id: 'a' }, { upload: 1 }], 1],
    ['a duplicated upload index', [{ upload: 0 }, { upload: 0 }], 1],
    ['an uploaded file missing from the order', [{ id: 'a' }], 1],
    ['an entry with both id and upload', [{ id: 'a', upload: 0 }], 1],
    ['an empty entry', [{}], 0]
  ])('rejects %s with 400', (_name, order, uploads) => {
    expect(() => planPageSync(existing, order, uploads)).toThrow(
      expect.objectContaining({ statusCode: 400 })
    )
  })
})
