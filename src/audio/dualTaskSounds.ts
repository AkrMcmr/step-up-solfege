import { beatRole, cyclePosition, isDemoPhase } from './dualTaskPattern'
import type { DualTaskLevel } from '../levels/dualTaskLevels'

function playTone(
  ctx: AudioContext,
  time: number,
  freq: number,
  gainLevel: number,
  decaySec: number,
  type: OscillatorType = 'sine',
): void {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(gainLevel, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + decaySec)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(time)
  osc.stop(time + decaySec + 0.02)
}

/**
 * Click renderer for MetronomeEngine's `renderClick` hook: count-in gets a
 * neutral click, the demo phase plays a distinct timbre per role (low
 * woodblock-ish tone for hand, higher bell tone for voice) so the pattern
 * can be learned by ear, and the live phase gets one soft anchor click per
 * cycle downbeat.
 */
export function renderDualTaskClick(
  ctx: AudioContext,
  time: number,
  beat: { index: number; accent: boolean },
  level: DualTaskLevel,
): void {
  if (beat.index < 0) {
    playTone(ctx, time, beat.accent ? 1500 : 1000, beat.accent ? 0.5 : 0.3, 0.05)
    return
  }

  if (isDemoPhase(beat.index, level)) {
    const pos = cyclePosition(beat.index, level.gridSize)
    const role = beatRole(pos, level)
    if (role === 'hand' || role === 'both') playTone(ctx, time, 300, 0.5, 0.08, 'triangle')
    if (role === 'voice' || role === 'both') playTone(ctx, time, 1200, 0.35, 0.25)
    return
  }

  playTone(ctx, time, 800, 0.12, 0.04)
}

export function playReferenceTone(ctx: AudioContext, frequency: number, durationSec = 1.2): void {
  playTone(ctx, ctx.currentTime, frequency, 0.3, durationSec)
}
