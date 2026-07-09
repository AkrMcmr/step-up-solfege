export interface DualTaskPatternConfig {
  gridSize: number
  handOnsets: number[]
  voiceOnsets: number[]
  demoCycles: number
}

export type BeatRole = 'hand' | 'voice' | 'both' | 'none'

export function cyclePosition(beatIndex: number, gridSize: number): number {
  return ((beatIndex % gridSize) + gridSize) % gridSize
}

export function cycleNumber(beatIndex: number, gridSize: number): number {
  return Math.floor(beatIndex / gridSize)
}

export function beatRole(
  pos: number,
  config: Pick<DualTaskPatternConfig, 'handOnsets' | 'voiceOnsets'>,
): BeatRole {
  const isHand = config.handOnsets.includes(pos)
  const isVoice = config.voiceOnsets.includes(pos)
  if (isHand && isVoice) return 'both'
  if (isHand) return 'hand'
  if (isVoice) return 'voice'
  return 'none'
}

export function isDemoPhase(beatIndex: number, config: DualTaskPatternConfig): boolean {
  return cycleNumber(beatIndex, config.gridSize) < config.demoCycles
}

/**
 * During the demo phase every hand/voice onset plays audibly so the pattern
 * can be learned by ear. During the live phase only the downbeat of each
 * cycle plays, as a soft anchor — everything else must be felt, not heard.
 */
export function isDualTaskBeatAudible(beatIndex: number, config: DualTaskPatternConfig): boolean {
  const pos = cyclePosition(beatIndex, config.gridSize)
  if (isDemoPhase(beatIndex, config)) {
    return beatRole(pos, config) !== 'none'
  }
  return pos === 0
}
