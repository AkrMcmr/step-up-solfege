import { describe, expect, it } from 'vitest'
import { buildPitchSample, centsFromFrequencies, classifyCents, summarizePitch } from './pitchScoring'

describe('centsFromFrequencies', () => {
  it('is zero for identical frequencies', () => {
    expect(centsFromFrequencies(440, 440)).toBeCloseTo(0, 5)
  })

  it('is +1200 cents for one octave up', () => {
    expect(centsFromFrequencies(880, 440)).toBeCloseTo(1200, 5)
  })

  it('is negative when flat', () => {
    expect(centsFromFrequencies(430, 440)).toBeLessThan(0)
  })
})

describe('classifyCents', () => {
  it('classifies within each window', () => {
    expect(classifyCents(0)).toBe('perfect')
    expect(classifyCents(14)).toBe('perfect')
    expect(classifyCents(20)).toBe('good')
    expect(classifyCents(-35)).toBe('good')
    expect(classifyCents(60)).toBe('ok')
    expect(classifyCents(150)).toBe('miss')
  })
})

describe('buildPitchSample', () => {
  it('scores a miss when there is no pitch reading', () => {
    const sample = buildPitchSample(0, null, 440)
    expect(sample.judgement).toBe('miss')
    expect(sample.deltaCents).toBeNull()
  })

  it('scores in-tune singing as perfect', () => {
    const sample = buildPitchSample(0, 441, 440)
    expect(sample.judgement).toBe('perfect')
  })
})

describe('summarizePitch', () => {
  it('handles an empty sample list without dividing by zero', () => {
    const summary = summarizePitch([])
    expect(summary.score).toBe(0)
    expect(summary.totalSamples).toBe(0)
  })

  it('scores a flawless run as 100 with grade S', () => {
    const samples = [buildPitchSample(0, 440, 440), buildPitchSample(1, 440, 440)]
    const summary = summarizePitch(samples)
    expect(summary.score).toBe(100)
    expect(summary.grade).toBe('S')
  })
})
