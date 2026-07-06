import { describe, expect, it } from 'vitest'
import { classifyDelta, matchTapsToBeats, summarize } from './scoreEngine'

describe('classifyDelta', () => {
  it('classifies within each judgement window', () => {
    expect(classifyDelta(0)).toBe('perfect')
    expect(classifyDelta(29)).toBe('perfect')
    expect(classifyDelta(-30)).toBe('perfect')
    expect(classifyDelta(50)).toBe('good')
    expect(classifyDelta(-70)).toBe('good')
    expect(classifyDelta(120)).toBe('ok')
    expect(classifyDelta(200)).toBe('miss')
  })
})

describe('matchTapsToBeats', () => {
  const beatInterval = 0.5 // 120bpm

  it('matches a perfectly-timed tap to each beat', () => {
    const beatTimes = [1, 1.5, 2, 2.5]
    const tapTimes = [1, 1.5, 2, 2.5]
    const judgements = matchTapsToBeats(beatTimes, tapTimes, beatInterval)
    expect(judgements.every((j) => j.judgement === 'perfect')).toBe(true)
    expect(judgements.every((j) => j.tapTime !== null)).toBe(true)
  })

  it('marks a beat with no nearby tap as a miss', () => {
    const beatTimes = [1, 1.5, 2]
    const tapTimes = [1, 2] // beat at 1.5 has nothing nearby
    const judgements = matchTapsToBeats(beatTimes, tapTimes, beatInterval)
    expect(judgements[1].judgement).toBe('miss')
    expect(judgements[1].tapTime).toBeNull()
    expect(judgements[0].judgement).toBe('perfect')
    expect(judgements[2].judgement).toBe('perfect')
  })

  it('does not double-count a single tap for two beats', () => {
    const beatTimes = [1, 1.02]
    const tapTimes = [1.01]
    const judgements = matchTapsToBeats(beatTimes, tapTimes, beatInterval)
    const matched = judgements.filter((j) => j.tapTime !== null)
    expect(matched).toHaveLength(1)
  })

  it('ignores extra unmatched taps', () => {
    const beatTimes = [1]
    const tapTimes = [1, 5]
    const judgements = matchTapsToBeats(beatTimes, tapTimes, beatInterval)
    expect(judgements).toHaveLength(1)
    expect(judgements[0].tapTime).toBe(1)
  })

  it('caps the matching window at the OK threshold even for slow tempos', () => {
    const slowInterval = 2 // way bigger than the 140ms OK window
    const beatTimes = [1]
    const tapTimes = [1.2] // 200ms away, should not match
    const judgements = matchTapsToBeats(beatTimes, tapTimes, slowInterval)
    expect(judgements[0].judgement).toBe('miss')
    expect(judgements[0].tapTime).toBeNull()
  })
})

describe('summarize', () => {
  it('scores a flawless run as 100 with grade S', () => {
    const judgements = matchTapsToBeats([1, 1.5, 2], [1, 1.5, 2], 0.5)
    const summary = summarize(judgements)
    expect(summary.score).toBe(100)
    expect(summary.grade).toBe('S')
    expect(summary.misses).toBe(0)
    expect(summary.deviationMs).toBe(0)
  })

  it('scores an all-miss run as 0 with grade D', () => {
    const judgements = matchTapsToBeats([1, 1.5, 2], [], 0.5)
    const summary = summarize(judgements)
    expect(summary.score).toBe(0)
    expect(summary.grade).toBe('D')
    expect(summary.misses).toBe(3)
  })

  it('handles an empty beat list without dividing by zero', () => {
    const summary = summarize([])
    expect(summary.score).toBe(0)
    expect(summary.totalBeats).toBe(0)
    expect(summary.averageAbsDeltaMs).toBe(0)
  })
})
