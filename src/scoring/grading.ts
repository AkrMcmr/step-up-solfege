import type { Grade, Judgement } from './types'

export const POINTS: Record<Judgement, number> = {
  perfect: 100,
  good: 80,
  ok: 50,
  miss: 0,
}

export function toGrade(score: number): Grade {
  if (score >= 95) return 'S'
  if (score >= 85) return 'A'
  if (score >= 70) return 'B'
  if (score >= 50) return 'C'
  return 'D'
}

export function scoreFromJudgements(judgements: Judgement[]): number {
  if (!judgements.length) return 0
  const total = judgements.reduce((sum, j) => sum + POINTS[j], 0)
  return Math.round(total / judgements.length)
}
