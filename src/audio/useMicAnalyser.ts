import { useEffect, useRef, useState } from 'react'

export interface MicSample {
  time: number
  rms: number
  buffer: Float32Array
}

const DEFAULT_INTERVAL_MS = 40
const FFT_SIZE = 2048

/**
 * Opens the microphone while `active` is true and delivers periodic
 * {time, rms, buffer} samples on the AudioContext clock, so voice onset/
 * pitch detection can be compared directly against scheduled beat times.
 */
export function useMicAnalyser(
  ctx: AudioContext | null,
  active: boolean,
  onSample: (sample: MicSample) => void,
  intervalMs: number = DEFAULT_INTERVAL_MS,
): { error: string | null } {
  const [error, setError] = useState<string | null>(null)
  const onSampleRef = useRef(onSample)
  onSampleRef.current = onSample

  useEffect(() => {
    if (!ctx || !active) return
    let cancelled = false
    let stream: MediaStream | null = null
    let source: MediaStreamAudioSourceNode | null = null
    let analyser: AnalyserNode | null = null
    let timerId: number | null = null

    setError(null)

    navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } })
      .then((mediaStream) => {
        if (cancelled) {
          mediaStream.getTracks().forEach((track) => track.stop())
          return
        }
        stream = mediaStream
        source = ctx.createMediaStreamSource(mediaStream)
        analyser = ctx.createAnalyser()
        analyser.fftSize = FFT_SIZE
        source.connect(analyser)

        const buffer = new Float32Array(analyser.fftSize)
        timerId = window.setInterval(() => {
          analyser!.getFloatTimeDomainData(buffer)
          let sumSquares = 0
          for (let i = 0; i < buffer.length; i++) sumSquares += buffer[i] * buffer[i]
          const rms = Math.sqrt(sumSquares / buffer.length)
          onSampleRef.current({ time: ctx.currentTime, rms, buffer: buffer.slice() })
        }, intervalMs)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'マイクを利用できませんでした')
        }
      })

    return () => {
      cancelled = true
      if (timerId !== null) window.clearInterval(timerId)
      source?.disconnect()
      analyser?.disconnect()
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [ctx, active, intervalMs])

  return { error }
}
