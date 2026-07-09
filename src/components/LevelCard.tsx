import type { LevelProgress } from '../state/useProgress'

export interface LevelCardLevel {
  id: string
  title: string
  description: string
  status: 'available' | 'comingSoon'
}

interface LevelCardProps {
  level: LevelCardLevel
  unlocked: boolean
  progress?: LevelProgress
  onSelect: () => void
}

export function LevelCard({ level, unlocked, progress, onSelect }: LevelCardProps) {
  const comingSoon = level.status === 'comingSoon'
  const disabled = comingSoon || !unlocked

  return (
    <div className={`level-card${disabled ? ' is-disabled' : ''}`}>
      <div className="level-card-body">
        <h2>{level.title}</h2>
        <p>{level.description}</p>
        {!comingSoon && progress && (
          <p className="level-card-stats">
            ベストスコア: {progress.bestScore}点{progress.cleared ? ' ・ クリア済み' : ''}
          </p>
        )}
      </div>
      <button type="button" disabled={disabled} onClick={onSelect}>
        {comingSoon ? '近日公開' : unlocked ? 'はじめる' : 'ロック中'}
      </button>
    </div>
  )
}
