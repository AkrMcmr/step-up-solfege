export type Judgement = 'perfect' | 'good' | 'ok' | 'miss'

export interface BeatJudgement {
  beatIndex: number
  beatTime: number
  tapTime: number | null
  deltaMs: number | null
  judgement: Judgement
}

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D'

export interface ScoreSummary {
  totalBeats: number
  hits: number
  misses: number
  perfectCount: number
  goodCount: number
  okCount: number
  averageAbsDeltaMs: number
  deviationMs: number
  score: number
  grade: Grade
}

export interface PitchSample {
  onsetIndex: number
  deltaCents: number | null
  judgement: Judgement
}

export interface PitchSummary {
  totalSamples: number
  hits: number
  misses: number
  perfectCount: number
  goodCount: number
  okCount: number
  averageAbsDeltaCents: number
  deviationCents: number
  score: number
  grade: Grade
}

export interface DualTaskResult {
  hand: ScoreSummary
  voiceRhythm: ScoreSummary
  voicePitch: PitchSummary
  overallScore: number
  overallGrade: Grade
}
