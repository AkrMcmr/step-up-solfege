const DEFAULT_ONSET_RMS = 0.02
const DEFAULT_MIN_GAP_SEC = 0.15

/**
 * Rising-edge RMS onset detector: fires once when the signal crosses above
 * threshold after having been below it, debounced so a single sustained
 * note (or vibrato wobble) doesn't retrigger.
 */
export class VoiceOnsetDetector {
  private isActive = false
  private lastOnsetTime = -Infinity
  private readonly onsetRms: number
  private readonly minGapSec: number

  constructor(onsetRms: number = DEFAULT_ONSET_RMS, minGapSec: number = DEFAULT_MIN_GAP_SEC) {
    this.onsetRms = onsetRms
    this.minGapSec = minGapSec
  }

  update(rms: number, time: number): boolean {
    const above = rms >= this.onsetRms
    let onset = false
    if (above && !this.isActive && time - this.lastOnsetTime >= this.minGapSec) {
      onset = true
      this.lastOnsetTime = time
    }
    this.isActive = above
    return onset
  }

  reset(): void {
    this.isActive = false
    this.lastOnsetTime = -Infinity
  }
}
