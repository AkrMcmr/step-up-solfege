import { describe, expect, it } from 'vitest'
import { beatRole, cycleNumber, cyclePosition, isDemoPhase, isDualTaskBeatAudible } from './dualTaskPattern'

describe('cyclePosition', () => {
  it('wraps within the grid for indices beyond one cycle', () => {
    expect(cyclePosition(0, 8)).toBe(0)
    expect(cyclePosition(7, 8)).toBe(7)
    expect(cyclePosition(8, 8)).toBe(0)
    expect(cyclePosition(11, 8)).toBe(3)
  })

  it('wraps negative indices (count-in beats) into a valid grid position', () => {
    expect(cyclePosition(-1, 8)).toBe(7)
    expect(cyclePosition(-4, 8)).toBe(4)
  })
})

describe('cycleNumber', () => {
  it('floors toward zero for positive indices', () => {
    expect(cycleNumber(0, 8)).toBe(0)
    expect(cycleNumber(7, 8)).toBe(0)
    expect(cycleNumber(8, 8)).toBe(1)
    expect(cycleNumber(23, 8)).toBe(2)
  })
})

describe('beatRole', () => {
  const config = { handOnsets: [0, 4], voiceOnsets: [2, 6] }

  it('classifies hand-only, voice-only, and empty positions', () => {
    expect(beatRole(0, config)).toBe('hand')
    expect(beatRole(2, config)).toBe('voice')
    expect(beatRole(1, config)).toBe('none')
  })

  it('classifies a shared onset as both', () => {
    expect(beatRole(0, { handOnsets: [0], voiceOnsets: [0] })).toBe('both')
  })
})

describe('isDemoPhase', () => {
  const config = { gridSize: 8, handOnsets: [], voiceOnsets: [], demoCycles: 2 }

  it('is true for beats within the demo cycles', () => {
    expect(isDemoPhase(0, config)).toBe(true)
    expect(isDemoPhase(15, config)).toBe(true)
  })

  it('is false once live cycles begin', () => {
    expect(isDemoPhase(16, config)).toBe(false)
  })
})

describe('isDualTaskBeatAudible', () => {
  const config = { gridSize: 8, handOnsets: [0, 4], voiceOnsets: [3, 7], demoCycles: 2 }

  it('plays every onset during the demo phase, stays silent on rests', () => {
    expect(isDualTaskBeatAudible(0, config)).toBe(true) // hand
    expect(isDualTaskBeatAudible(3, config)).toBe(true) // voice
    expect(isDualTaskBeatAudible(1, config)).toBe(false) // rest
  })

  it('plays only the cycle downbeat once the live phase begins', () => {
    expect(isDualTaskBeatAudible(16, config)).toBe(true) // pos 0 of live cycle
    expect(isDualTaskBeatAudible(20, config)).toBe(false) // pos 4, hand onset but not pos 0
    expect(isDualTaskBeatAudible(19, config)).toBe(false) // pos 3, voice onset but not pos 0
  })
})
