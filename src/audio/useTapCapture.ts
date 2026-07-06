import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * Captures taps as AudioContext-clock timestamps so they compare directly
 * against beat times scheduled by MetronomeEngine. Space/Enter keydown and
 * pointerdown on the pad both count as a tap.
 */
export function useTapCapture(
  ctx: AudioContext | null,
  active: boolean,
  padRef: RefObject<HTMLElement | null>,
  onTap: (time: number) => void,
): void {
  const onTapRef = useRef(onTap)
  onTapRef.current = onTap

  useEffect(() => {
    if (!active || !ctx) return
    const pad = padRef.current
    if (!pad) return

    const registerTap = () => onTapRef.current(ctx.currentTime)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return
      if (event.code !== 'Space' && event.code !== 'Enter') return
      event.preventDefault()
      registerTap()
    }

    const handlePointerDown = (event: PointerEvent) => {
      event.preventDefault()
      registerTap()
    }

    window.addEventListener('keydown', handleKeyDown)
    pad.addEventListener('pointerdown', handlePointerDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      pad.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [ctx, active, padRef])
}
