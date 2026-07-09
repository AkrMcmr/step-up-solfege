const SILENCE_RMS = 0.01

function rms(buffer: Float32Array): number {
  let sumSquares = 0
  for (let i = 0; i < buffer.length; i++) sumSquares += buffer[i] * buffer[i]
  return Math.sqrt(sumSquares / buffer.length)
}

function correlationAt(buffer: Float32Array, lag: number): number {
  let sum = 0
  for (let i = 0; i < buffer.length - lag; i++) sum += buffer[i] * buffer[i + lag]
  return sum
}

/**
 * Autocorrelation pitch detector biased to within one octave of an expected
 * frequency. Ear-training/pitch-matching apps know the target note up front,
 * so narrowing the lag search range this way sidesteps the octave-doubling
 * errors that plague general-purpose autocorrelation pitch trackers — at the
 * cost of being useless for detecting an unknown pitch.
 */
export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
  expectedFreq: number,
): number | null {
  if (rms(buffer) < SILENCE_RMS) return null

  const minFreq = expectedFreq / 2
  const maxFreq = expectedFreq * 2
  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq))
  const maxLag = Math.min(buffer.length - 2, Math.ceil(sampleRate / minFreq))
  if (minLag >= maxLag) return null

  let bestLag = -1
  let bestCorrelation = 0
  for (let lag = minLag; lag <= maxLag; lag++) {
    const correlation = correlationAt(buffer, lag)
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation
      bestLag = lag
    }
  }
  if (bestLag <= 0) return null

  // Parabolic interpolation around the peak for sub-sample lag precision.
  const y1 = correlationAt(buffer, bestLag - 1)
  const y2 = bestCorrelation
  const y3 = correlationAt(buffer, bestLag + 1)
  const denom = y1 - 2 * y2 + y3
  const shift = denom !== 0 ? (0.5 * (y1 - y3)) / denom : 0
  const refinedLag = bestLag + shift

  if (refinedLag <= 0) return null
  return sampleRate / refinedLag
}
