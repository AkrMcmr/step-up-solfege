export interface ScheduledBeat {
  /** -countInBeats .. -1 for count-in clicks, 0..totalBeats-1 for scored beats */
  index: number
  /** AudioContext time (seconds) the click is scheduled to play */
  time: number
  audible: boolean
  accent: boolean
}

export interface MetronomeOptions {
  bpm: number
  totalBeats: number
  countInBeats?: number
  accentEvery?: number
  /** Decide whether a scored beat (index >= 0) plays a click. Count-in is always audible. */
  isAudible?: (beatIndex: number, totalBeats: number) => boolean
  /** Overrides the default click sound, e.g. to give hand/voice cues distinct timbres. */
  renderClick?: (ctx: AudioContext, time: number, beat: { index: number; accent: boolean }) => void
}

const SCHEDULE_AHEAD_SEC = 0.1
const LOOKAHEAD_MS = 25
const STARTUP_DELAY_SEC = 0.15

export class MetronomeEngine {
  private ctx: AudioContext
  private bpm: number
  private totalBeats: number
  private countInBeats: number
  private accentEvery: number
  private isAudible: (beatIndex: number, totalBeats: number) => boolean
  private renderClick?: (ctx: AudioContext, time: number, beat: { index: number; accent: boolean }) => void
  private beatInterval: number
  private nextBeatIndex: number
  private nextBeatTime = 0
  private timerId: number | null = null
  private baseTime = 0
  private onBeatScheduled?: (beat: ScheduledBeat) => void
  private onFinished?: () => void

  constructor(ctx: AudioContext, options: MetronomeOptions) {
    this.ctx = ctx
    this.bpm = options.bpm
    this.totalBeats = options.totalBeats
    this.countInBeats = options.countInBeats ?? 4
    this.accentEvery = options.accentEvery ?? 4
    this.isAudible = options.isAudible ?? (() => true)
    this.renderClick = options.renderClick
    this.beatInterval = 60 / this.bpm
    this.nextBeatIndex = -this.countInBeats
  }

  get secondsPerBeat(): number {
    return this.beatInterval
  }

  start(onBeatScheduled: (beat: ScheduledBeat) => void, onFinished: () => void): void {
    this.onBeatScheduled = onBeatScheduled
    this.onFinished = onFinished
    this.nextBeatIndex = -this.countInBeats
    this.baseTime = this.ctx.currentTime + STARTUP_DELAY_SEC
    this.nextBeatTime = this.baseTime
    this.scheduleLoop()
  }

  stop(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId)
      this.timerId = null
    }
  }

  /** Absolute AudioContext time a given scored beat (>=0) will play at. */
  getBeatTime(index: number): number {
    return this.baseTime + (index + this.countInBeats) * this.beatInterval
  }

  private scheduleLoop = (): void => {
    while (
      this.nextBeatTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC &&
      this.nextBeatIndex < this.totalBeats
    ) {
      const index = this.nextBeatIndex
      const isCountIn = index < 0
      const audible = isCountIn ? true : this.isAudible(index, this.totalBeats)
      const accent = isCountIn ? index === -this.countInBeats : index % this.accentEvery === 0
      const beat: ScheduledBeat = { index, time: this.nextBeatTime, audible, accent }

      if (audible) {
        if (this.renderClick) {
          this.renderClick(this.ctx, beat.time, { index, accent })
        } else {
          this.playClick(beat.time, accent)
        }
      }
      this.onBeatScheduled?.(beat)

      this.nextBeatTime += this.beatInterval
      this.nextBeatIndex += 1
    }

    if (this.nextBeatIndex >= this.totalBeats) {
      const remainingMs = Math.max(0, (this.nextBeatTime - this.ctx.currentTime) * 1000)
      this.timerId = window.setTimeout(() => this.onFinished?.(), remainingMs + 60)
      return
    }

    this.timerId = window.setTimeout(this.scheduleLoop, LOOKAHEAD_MS)
  }

  private playClick(time: number, accent: boolean): void {
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.frequency.value = accent ? 1500 : 1000
    gain.gain.setValueAtTime(accent ? 0.6 : 0.35, time)
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05)
    osc.connect(gain)
    gain.connect(this.ctx.destination)
    osc.start(time)
    osc.stop(time + 0.06)
  }
}
