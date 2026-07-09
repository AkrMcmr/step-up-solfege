import { useRef, useState } from 'react'
import { MetronomeEngine } from '../audio/metronomeEngine'
import type { ScheduledBeat } from '../audio/metronomeEngine'
import { useTapCapture } from '../audio/useTapCapture'
import { useMicAnalyser } from '../audio/useMicAnalyser'
import type { MicSample } from '../audio/useMicAnalyser'
import { VoiceOnsetDetector } from '../audio/voiceOnsetDetector'
import { detectPitch } from '../audio/pitchDetector'
import { beatRole, cycleNumber, cyclePosition } from '../audio/dualTaskPattern'
import { renderDualTaskClick, playReferenceTone } from '../audio/dualTaskSounds'
import { classifyDelta, matchTapsToBeats, summarize } from '../scoring/scoreEngine'
import { buildPitchSample, summarizePitch } from '../scoring/pitchScoring'
import { toGrade } from '../scoring/grading'
import type { DualTaskResult, Judgement } from '../scoring/types'
import { median } from '../utils/math'
import { getDualTaskLevel } from '../levels/dualTaskLevels'
import { PatternGrid } from '../components/PatternGrid'

interface DualTaskTrainingScreenProps {
  levelId: string
  onQuit: () => void
  onFinish: (result: DualTaskResult, unlockScore: number) => void
}

type Phase = 'ready' | 'countIn' | 'demo' | 'live' | 'finished'

const COUNT_IN_BEATS = 4

function scheduleAt(ctx: AudioContext, time: number, callback: () => void): number {
  const delayMs = Math.max(0, (time - ctx.currentTime) * 1000)
  return window.setTimeout(callback, delayMs)
}

export function DualTaskTrainingScreen({ levelId, onQuit, onFinish }: DualTaskTrainingScreenProps) {
  const level = getDualTaskLevel(levelId)

  const [phase, setPhase] = useState<Phase>('ready')
  const [countInLabel, setCountInLabel] = useState('')
  const [currentPos, setCurrentPos] = useState<number | null>(null)
  const [cycleLabel, setCycleLabel] = useState('')
  const [handJudgement, setHandJudgement] = useState<Judgement | null>(null)
  const [handFlashKey, setHandFlashKey] = useState(0)
  const [voiceJudgement, setVoiceJudgement] = useState<Judgement | null>(null)
  const [voiceFlashKey, setVoiceFlashKey] = useState(0)
  const [livePitchCents, setLivePitchCents] = useState<number | null>(null)

  const ctxRef = useRef<AudioContext | null>(null)
  const engineRef = useRef<MetronomeEngine | null>(null)
  const timeoutsRef = useRef<number[]>([])
  const padRef = useRef<HTMLDivElement | null>(null)

  const handBeatTimesRef = useRef<number[]>([])
  const voiceBeatTimesRef = useRef<number[]>([])
  const handTapTimesRef = useRef<number[]>([])
  const voiceOnsetTimesRef = useRef<number[]>([])
  const pitchLogRef = useRef<{ time: number; freq: number | null }[]>([])
  const handMatchedRef = useRef<Set<number>>(new Set())
  const voiceMatchedRef = useRef<Set<number>>(new Set())
  const onsetDetectorRef = useRef(new VoiceOnsetDetector())

  useTapCapture(ctxRef.current, phase === 'live', padRef, handleHandTap)
  const micActive = phase === 'countIn' || phase === 'demo' || phase === 'live'
  const { error: micError } = useMicAnalyser(ctxRef.current, micActive, handleMicSample, 40)

  if (!level || level.status === 'comingSoon') {
    return (
      <div className="screen">
        <p>このレベルはまだ利用できません。</p>
        <button type="button" onClick={onQuit}>
          ホームへ戻る
        </button>
      </div>
    )
  }

  function ensureAudioContext(): AudioContext {
    const ctx = ctxRef.current ?? new AudioContext()
    ctxRef.current = ctx
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return ctx
  }

  function handlePlayReference() {
    const ctx = ensureAudioContext()
    playReferenceTone(ctx, level!.targetNote.frequency)
  }

  function handleHandTap(tapTime: number) {
    handTapTimesRef.current.push(tapTime)
    const beatInterval = engineRef.current?.secondsPerBeat ?? 60 / level!.pulseBpm
    const windowSec = Math.min(beatInterval / 2, 0.14)
    let bestIndex = -1
    let bestDelta = Infinity
    handBeatTimesRef.current.forEach((beatTime, idx) => {
      if (handMatchedRef.current.has(idx)) return
      const delta = tapTime - beatTime
      if (Math.abs(delta) <= windowSec && Math.abs(delta) < Math.abs(bestDelta)) {
        bestDelta = delta
        bestIndex = idx
      }
    })
    const judgement: Judgement = bestIndex >= 0 ? classifyDelta(bestDelta * 1000) : 'miss'
    if (bestIndex >= 0) handMatchedRef.current.add(bestIndex)
    setHandJudgement(judgement)
    setHandFlashKey((k) => k + 1)
  }

  function handleMicSample(sample: MicSample) {
    const ctx = ctxRef.current
    const isOnset = onsetDetectorRef.current.update(sample.rms, sample.time)
    const freq = ctx ? detectPitch(sample.buffer, ctx.sampleRate, level!.targetNote.frequency) : null
    pitchLogRef.current.push({ time: sample.time, freq })

    if (freq !== null) {
      setLivePitchCents(1200 * Math.log2(freq / level!.targetNote.frequency))
    } else {
      setLivePitchCents(null)
    }

    if (!isOnset || phase !== 'live') return

    voiceOnsetTimesRef.current.push(sample.time)
    const beatInterval = engineRef.current?.secondsPerBeat ?? 60 / level!.pulseBpm
    const windowSec = Math.min(beatInterval / 2, 0.14)
    let bestIndex = -1
    let bestDelta = Infinity
    voiceBeatTimesRef.current.forEach((beatTime, idx) => {
      if (voiceMatchedRef.current.has(idx)) return
      const delta = sample.time - beatTime
      if (Math.abs(delta) <= windowSec && Math.abs(delta) < Math.abs(bestDelta)) {
        bestDelta = delta
        bestIndex = idx
      }
    })
    const judgement: Judgement = bestIndex >= 0 ? classifyDelta(bestDelta * 1000) : 'miss'
    if (bestIndex >= 0) voiceMatchedRef.current.add(bestIndex)
    setVoiceJudgement(judgement)
    setVoiceFlashKey((k) => k + 1)
  }

  function handleStart() {
    const ctx = ensureAudioContext()

    handBeatTimesRef.current = []
    voiceBeatTimesRef.current = []
    handTapTimesRef.current = []
    voiceOnsetTimesRef.current = []
    pitchLogRef.current = []
    handMatchedRef.current = new Set()
    voiceMatchedRef.current = new Set()
    onsetDetectorRef.current.reset()
    setCurrentPos(null)
    setCycleLabel('')
    setHandJudgement(null)
    setVoiceJudgement(null)
    setLivePitchCents(null)
    setPhase('countIn')

    const totalBeats = level!.gridSize * (level!.demoCycles + level!.cycles)
    const engine = new MetronomeEngine(ctx, {
      bpm: level!.pulseBpm,
      totalBeats,
      countInBeats: COUNT_IN_BEATS,
      isAudible: (index) => {
        const pos = cyclePosition(index, level!.gridSize)
        const cycle = cycleNumber(index, level!.gridSize)
        if (cycle < level!.demoCycles) return beatRole(pos, level!) !== 'none'
        return pos === 0
      },
      renderClick: (renderCtx, time, beat) => renderDualTaskClick(renderCtx, time, beat, level!),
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

      const pos = cyclePosition(beat.index, level!.gridSize)
      const cycle = cycleNumber(beat.index, level!.gridSize)
      setCurrentPos(pos)

      if (cycle < level!.demoCycles) {
        setPhase('demo')
        setCycleLabel(`お手本 ${cycle + 1} / ${level!.demoCycles}`)
        return
      }

      setPhase('live')
      const liveCycle = cycle - level!.demoCycles
      setCycleLabel(`本番 ${liveCycle + 1} / ${level!.cycles}`)

      const role = beatRole(pos, level!)
      if (role === 'hand' || role === 'both') handBeatTimesRef.current.push(beat.time)
      if (role === 'voice' || role === 'both') voiceBeatTimesRef.current.push(beat.time)
    })
    timeoutsRef.current.push(id)
  }

  function handleFinished() {
    const beatInterval = engineRef.current?.secondsPerBeat ?? 60 / level!.pulseBpm

    const handJudgements = matchTapsToBeats(handBeatTimesRef.current, handTapTimesRef.current, beatInterval)
    const handSummary = summarize(handJudgements)

    const voiceRhythmJudgements = matchTapsToBeats(
      voiceBeatTimesRef.current,
      voiceOnsetTimesRef.current,
      beatInterval,
    )
    const voiceRhythmSummary = summarize(voiceRhythmJudgements)

    const sustainWindowSec = Math.min(beatInterval * 0.6, 0.35)
    const pitchSamples = voiceRhythmJudgements.map((judgement, idx) => {
      if (judgement.tapTime === null) return buildPitchSample(idx, null, level!.targetNote.frequency)
      const windowStart = judgement.tapTime + 0.05
      const windowEnd = judgement.tapTime + sustainWindowSec
      const freqsInWindow = pitchLogRef.current
        .filter((s) => s.time >= windowStart && s.time <= windowEnd && s.freq !== null)
        .map((s) => s.freq as number)
      const medianFreq = freqsInWindow.length ? median(freqsInWindow) : null
      return buildPitchSample(idx, medianFreq, level!.targetNote.frequency)
    })
    const voicePitchSummary = summarizePitch(pitchSamples)

    const overallScore = Math.round((handSummary.score + voiceRhythmSummary.score + voicePitchSummary.score) / 3)
    const result: DualTaskResult = {
      hand: handSummary,
      voiceRhythm: voiceRhythmSummary,
      voicePitch: voicePitchSummary,
      overallScore,
      overallGrade: toGrade(overallScore),
    }

    setPhase('finished')
    onFinish(result, level!.unlockScore)
  }

  function handleQuit() {
    engineRef.current?.stop()
    timeoutsRef.current.forEach((id) => window.clearTimeout(id))
    ctxRef.current?.close().catch(() => {})
    ctxRef.current = null
    onQuit()
  }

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
          <p className="training-hint">目標の音: {level.targetNote.name}</p>
          <button type="button" className="secondary-button" onClick={handlePlayReference}>
            基準音を聴く
          </button>
          <p className="training-hint">
            まずお手本({level.demoCycles}周)を聴いて、その後スペースキーで手を、声で歌いながら合わせよう。
          </p>
          <button type="button" className="primary-button" onClick={handleStart}>
            スタート
          </button>
        </div>
      )}

      {phase !== 'ready' && (
        <div className="training-body">
          <p className="progress-label">{cycleLabel}</p>
          <div className="stage" ref={padRef}>
            {countInLabel ? (
              <div className="count-in">{countInLabel}</div>
            ) : (
              <PatternGrid
                gridSize={level.gridSize}
                handOnsets={level.handOnsets}
                voiceOnsets={level.voiceOnsets}
                currentPos={currentPos}
              />
            )}
          </div>

          <div className="dual-feedback-row">
            <div className="dual-feedback-cell">
              <span className="dual-feedback-label">✋ 手</span>
              {handJudgement && (
                <span key={handFlashKey} className={`feedback-inline judgement-${handJudgement}`}>
                  {handJudgement.toUpperCase()}
                </span>
              )}
            </div>
            <div className="dual-feedback-cell">
              <span className="dual-feedback-label">🎤 声</span>
              {voiceJudgement && (
                <span key={voiceFlashKey} className={`feedback-inline judgement-${voiceJudgement}`}>
                  {voiceJudgement.toUpperCase()}
                </span>
              )}
            </div>
          </div>

          <p className="pitch-meter">
            {livePitchCents === null
              ? '音程: -'
              : `音程: ${livePitchCents > 0 ? '+' : ''}${livePitchCents.toFixed(0)} cent`}
          </p>

          {micError && <p className="mic-error">マイクを使用できません: {micError}</p>}
        </div>
      )}
    </div>
  )
}
