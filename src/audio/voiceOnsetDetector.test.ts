import { describe, expect, it } from 'vitest'
import { VoiceOnsetDetector } from './voiceOnsetDetector'

describe('VoiceOnsetDetector', () => {
  it('fires once when rms rises above threshold', () => {
    const detector = new VoiceOnsetDetector(0.02, 0.15)
    expect(detector.update(0.001, 0)).toBe(false)
    expect(detector.update(0.05, 0.1)).toBe(true)
  })

  it('does not retrigger while the note is sustained', () => {
    const detector = new VoiceOnsetDetector(0.02, 0.15)
    detector.update(0.05, 0)
    expect(detector.update(0.05, 0.05)).toBe(false)
    expect(detector.update(0.06, 0.1)).toBe(false)
  })

  it('fires again after a silence gap followed by a new onset', () => {
    const detector = new VoiceOnsetDetector(0.02, 0.15)
    detector.update(0.05, 0) // onset 1
    detector.update(0.001, 0.2) // drop to silence
    expect(detector.update(0.05, 0.4)).toBe(true) // onset 2
  })

  it('suppresses a retrigger inside the debounce gap even after a dip', () => {
    const detector = new VoiceOnsetDetector(0.02, 0.15)
    detector.update(0.05, 0) // onset 1
    detector.update(0.001, 0.05) // brief dip
    expect(detector.update(0.05, 0.08)).toBe(false) // too soon, still within min gap
  })

  it('resets internal state', () => {
    const detector = new VoiceOnsetDetector(0.02, 0.15)
    detector.update(0.05, 0)
    detector.reset()
    expect(detector.update(0.05, 0.01)).toBe(true)
  })
})
