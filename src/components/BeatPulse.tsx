interface BeatPulseProps {
  pulseKey: number
}

export function BeatPulse({ pulseKey }: BeatPulseProps) {
  return <div key={pulseKey} className="beat-pulse" />
}
