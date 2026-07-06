import { useEffect, useRef, useState } from 'react'
import { MetronomeEngine } from '../audio/metronomeEngine'
import type { ScheduledBeat } from '../audio/metronomeEngine'
import { useTapCapture } from '../audio/useTapCapture'
import { classifyDelta, matchTapsToBeats, summarize } from '../scoring/scoreEngine'
import type { Judgement, ScoreSummary } from '../scoring/types'
import { effectiveBpm, getLevel } from '../levels/levelDefinitions'
import { BeatPulse } from '../components/BeatPulse'
import { FeedbackFlash } from '../components/FeedbackFlash'

interface TrainingScreenProps {
  levelId: string
  onQuit: () => void
  onFinish: (summary: ScoreSummary, unlockScore: number) => void
}

type Phase = 'ready' | 'countIn' | 'active' | 'finished'

const COUNT_IN_BEATS = 4
const EMPTY_TALLY: Record<Judgement, number> = { perfect: 0, good: 0, ok: 0, miss: 0 }

function scheduleAt(ctx: AudioContext, time: number, callback: () => void): number {
  const delayMs = Math.max(0, (time - ctx.currentTime) * 1000)
  return window.setTimeout(callback, delayMs)
}

export function TrainingScreen({ levelId, onQuit, onFinish }: TrainingScreenProps) {
  const level = getLevel(levelId)

  const [phase, setPhase] = useState<Phase>('ready')
  const [countInLabel, setCountInLabel] = useState('')
  const [beatIndex, setBeatIndex] = useState(-1)
  const [pulseKey, setPulseKey] = useState(0)
  const [tapCount, setTapCount] = useState(0)
  const [flashKey, setFlashKey] = useState(0)
  const [lastJudgement, setLastJudgement] = useState<Judgement | null>(null)
  const [tally, setTally] = useState<Record<Judgement, number>>(EMPTY_TALLY)

  const ctxRef = useRef<AudioContext | null>(null)
  const engineRef = useRef<MetronomeEngine | null>(null)
  const beatTimesRef = useRef<number[]>([])
  const tapTimesRef = useRef<number[]>([])
  const matchedRef = useRef<Set<number>>(new Set())
  const timeoutsRef = useRef<number[]>([])
  const padRef = useRef<HTMLDivElement | null>(null)

  useTapCapture(ctxRef.current, phase === 'active', padRef, handleTap)

  useEffect(() => {
    return () => {
      engineRef.current?.stop()
      timeoutsRef.current.forEach((id) => window.clearTimeout(id))
      ctxRef.current?.close().catch(() => {})
    }
  }, [])

  if (!level) {
    return (
      <div className="screen">
        <p>レベルが見つかりませんでした。</p>
        <button type="button" onClick={onQuit}>
          ホームへ戻る
        </button>
      </div>
    )
  }

  function handleTap(tapTime: number) {
    tapTimesRef.current.push(tapTime)
    setTapCount((c) => c + 1)

    const beatInterval = engineRef.current?.secondsPerBeat ?? 60 / level!.bpm
    const matchWindowSec = Math.min(beatInterval / 2, 0.14)
    let bestIndex = -1
    let bestDelta = Infinity
    beatTimesRef.current.forEach((beatTime, idx) => {
      if (matchedRef.current.has(idx)) return
      const delta = tapTime - beatTime
      if (Math.abs(delta) <= matchWindowSec && Math.abs(delta) < Math.abs(bestDelta)) {
        bestDelta = delta
        bestIndex = idx
      }
    })

    const judgement: Judgement = bestIndex >= 0 ? classifyDelta(bestDelta * 1000) : 'miss'
    if (bestIndex >= 0) matchedRef.current.add(bestIndex)

    setLastJudgement(judgement)
    setFlashKey((k) => k + 1)
    setTally((prev) => ({ ...prev, [judgement]: prev[judgement] + 1 }))
  }

  function handleStart() {
    const ctx = ctxRef.current ?? new AudioContext()
    ctxRef.current = ctx
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    beatTimesRef.current = []
    tapTimesRef.current = []
    matchedRef.current = new Set()
    setTapCount(0)
    setTally(EMPTY_TALLY)
    setLastJudgement(null)
    setBeatIndex(-1)
    setPhase('countIn')

    const engine = new MetronomeEngine(ctx, {
      bpm: effectiveBpm(level!),
      totalBeats: level!.totalBeats,
      countInBeats: COUNT_IN_BEATS,
      accentEvery: level!.accentEvery,
      isAudible: level!.isAudible,
    })
    engineRef.current = engine

    engine.start(
      (beat) => scheduleBeatUi(ctx, beat),
      () => handleFinished(),
    )
  }

  function scheduleBeatUi(ctx: AudioContext, beat: ScheduledBeat) {
    const id = scheduleAt(ctx, beat.time, () => {
      if (beat.index < 0) {
        setCountInLabel(String(COUNT_IN_BEATS + beat.index + 1))
        return
      }
      setCountInLabel('')
      if (beat.index === 0) setPhase('active')
      beatTimesRef.current[beat.index] = beat.time
      setBeatIndex(beat.index)
      if (beat.audible) setPulseKey((k) => k + 1)
    })
    timeoutsRef.current.push(id)
  }

  function handleFinished() {
    const beatInterval = engineRef.current?.secondsPerBeat ?? 60 / level!.bpm
    const judgements = matchTapsToBeats(beatTimesRef.current, tapTimesRef.current, beatInterval)
    const summary = summarize(judgements)
    setPhase('finished')
    onFinish(summary, level!.unlockScore)
  }

  function handleQuit() {
    engineRef.current?.stop()
    timeoutsRef.current.forEach((id) => window.clearTimeout(id))
    onQuit()
  }

  const progressCount = Math.max(0, beatIndex + 1)

  return (
    <div className="screen training-screen">
      <header className="training-header">
        <button type="button" className="link-button" onClick={handleQuit}>
          ← やめる
        </button>
        <h2>{level.title}</h2>
      </header>

      {phase === 'ready' && (
        <div className="training-intro">
          <p>{level.description}</p>
          <p className="training-hint">スペースキー、または画面タップでリズムを刻みます。</p>
          <button type="button" className="primary-button" onClick={handleStart}>
            スタート
          </button>
        </div>
      )}

      {phase !== 'ready' && (
        <div className="training-body">
          <p className="progress-label">
            {progressCount} / {level.totalBeats}
          </p>
          <div className="stage" ref={padRef}>
            {countInLabel ? (
              <div className="count-in">{countInLabel}</div>
            ) : (
              <BeatPulse pulseKey={pulseKey} />
            )}
            <FeedbackFlash judgement={lastJudgement} flashKey={flashKey} />
          </div>
          <p className="tap-hint">タップ数: {tapCount}</p>
          <div className="tally">
            <span className="tally-perfect">Perfect {tally.perfect}</span>
            <span className="tally-good">Good {tally.good}</span>
            <span className="tally-ok">OK {tally.ok}</span>
            <span className="tally-miss">Miss {tally.miss}</span>
          </div>
        </div>
      )}
    </div>
  )
}
