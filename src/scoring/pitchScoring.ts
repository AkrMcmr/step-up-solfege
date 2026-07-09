import type { Judgement, PitchSample, PitchSummary } from './types'
import { scoreFromJudgements, toGrade } from './grading'

export const PITCH_WINDOWS_CENTS = {
  perfect: 15,
  good: 35,
  ok: 70,
} as const

export function classifyCents(deltaCents: number): Judgement {
  const abs = Math.abs(deltaCents)
  if (abs <= PITCH_WINDOWS_CENTS.perfect) return 'perfect'
  if (abs <= PITCH_WINDOWS_CENTS.good) return 'good'
  if (abs <= PITCH_WINDOWS_CENTS.ok) return 'ok'
  return 'miss'
}

export function centsFromFrequencies(actualHz: number, targetHz: number): number {
  return 1200 * Math.log2(actualHz / targetHz)
}

/**
 * Builds one pitch sample per voice onset. Onsets with no matched tap (from
 * the rhythm matching pass) or no usable pitch reading in their sustain
 * window score as a pitch miss too — you can't be in tune for a note you
 * never sang.
 */
export function buildPitchSample(
  onsetIndex: number,
  medianHz: number | null,
  targetHz: number,
): PitchSample {
  if (medianHz === null) {
    return { onsetIndex, deltaCents: null, judgement: 'miss' }
  }
  const deltaCents = centsFromFrequencies(medianHz, targetHz)
  return { onsetIndex, deltaCents, judgement: classifyCents(deltaCents) }
}

export function summarizePitch(samples: PitchSample[]): PitchSummary {
  const totalSamples = samples.length
  const misses = samples.filter((s) => s.judgement === 'miss').length
  const hits = totalSamples - misses
  const perfectCount = samples.filter((s) => s.judgement === 'perfect').length
  const goodCount = samples.filter((s) => s.judgement === 'good').length
  const okCount = samples.filter((s) => s.judgement === 'ok').length

  const deltas = samples.map((s) => s.deltaCents).filter((d): d is number => d !== null)

  const averageAbsDeltaCents = deltas.length
    ? deltas.reduce((sum, d) => sum + Math.abs(d), 0) / deltas.length
    : 0

  const mean = deltas.length ? deltas.reduce((sum, d) => sum + d, 0) / deltas.length : 0
  const variance = deltas.length
    ? deltas.reduce((sum, d) => sum + (d - mean) ** 2, 0) / deltas.length
    : 0
  const deviationCents = Math.sqrt(variance)

  const score = scoreFromJudgements(samples.map((s) => s.judgement))

  return {
    totalSamples,
    hits,
    misses,
    perfectCount,
    goodCount,
    okCount,
    averageAbsDeltaCents,
    deviationCents,
    score,
    grade: toGrade(score),
  }
}
