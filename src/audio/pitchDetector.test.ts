import { describe, expect, it } from 'vitest'
import { detectPitch } from './pitchDetector'

const SAMPLE_RATE = 48000

function sineBuffer(freq: number, length: number, sampleRate: number): Float32Array {
  const buffer = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    buffer[i] = Math.sin((2 * Math.PI * freq * i) / sampleRate)
  }
  return buffer
}

describe('detectPitch', () => {
  it('detects a pure sine tone close to its true frequency', () => {
    const freq = 261.63 // C4
    const buffer = sineBuffer(freq, 2048, SAMPLE_RATE)
    const detected = detectPitch(buffer, SAMPLE_RATE, freq)
    expect(detected).not.toBeNull()
    expect(detected!).toBeGreaterThan(freq * 0.99)
    expect(detected!).toBeLessThan(freq * 1.01)
  })

  it('returns null for silence', () => {
    const buffer = new Float32Array(2048)
    const detected = detectPitch(buffer, SAMPLE_RATE, 261.63)
    expect(detected).toBeNull()
  })

  it('locks onto the expected octave even when a higher harmonic is stronger', () => {
    const fundamental = 220
    const buffer = new Float32Array(4096)
    for (let i = 0; i < buffer.length; i++) {
      const t = i / SAMPLE_RATE
      // Second harmonic dominates in amplitude, fundamental is present but quieter.
      buffer[i] = 0.3 * Math.sin(2 * Math.PI * fundamental * t) + Math.sin(2 * Math.PI * fundamental * 2 * t)
    }
    const detected = detectPitch(buffer, SAMPLE_RATE, fundamental)
    expect(detected).not.toBeNull()
    expect(detected!).toBeGreaterThan(fundamental * 0.9)
    expect(detected!).toBeLessThan(fundamental * 1.1)
  })

  it('detects a slightly sharp tone as higher than the target', () => {
    const target = 440
    const sharp = 445 // ~20 cents sharp
    const buffer = sineBuffer(sharp, 2048, SAMPLE_RATE)
    const detected = detectPitch(buffer, SAMPLE_RATE, target)
    expect(detected).not.toBeNull()
    expect(detected!).toBeGreaterThan(target)
  })
})
