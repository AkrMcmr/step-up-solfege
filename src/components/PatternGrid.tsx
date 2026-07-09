import { beatRole } from '../audio/dualTaskPattern'

interface PatternGridProps {
  gridSize: number
  handOnsets: number[]
  voiceOnsets: number[]
  currentPos: number | null
}

export function PatternGrid({ gridSize, handOnsets, voiceOnsets, currentPos }: PatternGridProps) {
  const cells = Array.from({ length: gridSize }, (_, pos) => pos)

  return (
    <div className="pattern-grid">
      {cells.map((pos) => {
        const role = beatRole(pos, { handOnsets, voiceOnsets })
        const isCurrent = pos === currentPos
        return (
          <div
            key={pos}
            className={`pattern-cell pattern-cell-${role}${isCurrent ? ' is-current' : ''}`}
          >
            {role === 'hand' && '✋'}
            {role === 'voice' && '🎤'}
            {role === 'both' && '✋🎤'}
          </div>
        )
      })}
    </div>
  )
}
