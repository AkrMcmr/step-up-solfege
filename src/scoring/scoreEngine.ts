import type { BeatJudgement, Grade, Judgement, ScoreSummary } from './types'

export const JUDGEMENT_WINDOWS_MS = {
  perfect: 30,
  good: 70,
  ok: 140,
} as const

const POINTS: Record<Judgement, number> = {
  perfect: 100,
  good: 80,
  ok: 50,
  miss: 0,
}

export function classifyDelta(deltaMs: number): Judgement {
  const abs = Math.abs(deltaMs)
  if (abs <= JUDGEMENT_WINDOWS_MS.perfect) return 'perfect'
  if (abs <= JUDGEMENT_WINDOWS_MS.good) return 'good'
  if (abs <= JUDGEMENT_WINDOWS_MS.ok) return 'ok'
  return 'miss'
}

/**
 * Greedily matches each scored beat to the closest unused tap within one
 * beat-interval/2 (capped at the OK window). Beats with no nearby tap are
 * recorded as misses; extra/unmatched taps are simply ignored.
 */
export function matchTapsToBeats(
  beatTimes: number[],
  tapTimes: number[],
  beatIntervalSec: number,
): BeatJudgement[] {
  const windowSec = Math.min(beatIntervalSec / 2, JUDGEMENT_WINDOWS_MS.ok / 1000)
  const usedTaps = new Set<number>()
  const judgements: BeatJudgement[] = []

  for (let i = 0; i < beatTimes.length; i++) {
    const beatTime = beatTimes[i]
    let bestTapIndex = -1
    let bestDelta = Infinity

    for (let j = 0; j < tapTimes.length; j++) {
      if (usedTaps.has(j)) continue
      const delta = tapTimes[j] - beatTime
      if (Math.abs(delta) <= windowSec && Math.abs(delta) < Math.abs(bestDelta)) {
        bestDelta = delta
        bestTapIndex = j
      }
    }

    if (bestTapIndex >= 0) {
      usedTaps.add(bestTapIndex)
      const deltaMs = bestDelta * 1000
      judgements.push({
        beatIndex: i,
        beatTime,
        tapTime: tapTimes[bestTapIndex],
        deltaMs,
        judgement: classifyDelta(deltaMs),
      })
    } else {
      judgements.push({ beatIndex: i, beatTime, tapTime: null, deltaMs: null, judgement: 'miss' })
    }
  }

  return judgements
}

function toGrade(score: number): Grade {
  if (score >= 95) return 'S'
  if (score >= 85) return 'A'
  if (score >= 70) return 'B'
  if (score >= 50) return 'C'
  return 'D'
}

export function summarize(judgements: BeatJudgement[]): ScoreSummary {
  const totalBeats = judgements.length
  const misses = judgements.filter((j) => j.judgement === 'miss').length
  const hits = totalBeats - misses
  const perfectCount = judgements.filter((j) => j.judgement === 'perfect').length
  const goodCount = judgements.filter((j) => j.judgement === 'good').length
  const okCount = judgements.filter((j) => j.judgement === 'ok').length

  const deltas = judgements
    .map((j) => j.deltaMs)
    .filter((d): d is number => d !== null)

  const averageAbsDeltaMs = deltas.length
    ? deltas.reduce((sum, d) => sum + Math.abs(d), 0) / deltas.length
    : 0

  const mean = deltas.length ? deltas.reduce((sum, d) => sum + d, 0) / deltas.length : 0
  const variance = deltas.length
    ? deltas.reduce((sum, d) => sum + (d - mean) ** 2, 0) / deltas.length
    : 0
  const deviationMs = Math.sqrt(variance)

  const totalPoints = judgements.reduce((sum, j) => sum + POINTS[j.judgement], 0)
  const score = totalBeats ? Math.round(totalPoints / totalBeats) : 0

  return {
    totalBeats,
    hits,
    misses,
    perfectCount,
    goodCount,
    okCount,
    averageAbsDeltaMs,
    deviationMs,
    score,
    grade: toGrade(score),
  }
}
