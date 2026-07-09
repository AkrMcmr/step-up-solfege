import { describe, expect, it } from 'vitest'
import { median } from './math'

describe('median', () => {
  it('returns the middle value for an odd-length array', () => {
    expect(median([3, 1, 2])).toBe(2)
  })

  it('averages the two middle values for an even-length array', () => {
    expect(median([1, 2, 3, 4])).toBe(2.5)
  })

  it('handles a single value', () => {
    expect(median([5])).toBe(5)
  })
})
