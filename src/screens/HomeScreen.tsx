import { LEVELS } from '../levels/levelDefinitions'
import type { ProgressState } from '../state/useProgress'
import { LevelCard } from '../components/LevelCard'

interface HomeScreenProps {
  progress: ProgressState
  isUnlocked: (order: number) => boolean
  onSelectLevel: (levelId: string) => void
}

export function HomeScreen({ progress, isUnlocked, onSelectLevel }: HomeScreenProps) {
  return (
    <div className="screen home-screen">
      <header className="home-header">
        <h1>Step Up Solfège</h1>
        <p className="subtitle">リズム感を、基礎の基礎から百本ノックで鍛える。</p>
      </header>
      <div className="level-list">
        {LEVELS.map((level) => (
          <LevelCard
            key={level.id}
            level={level}
            unlocked={isUnlocked(level.order)}
            progress={progress[level.id]}
            onSelect={() => onSelectLevel(level.id)}
          />
        ))}
      </div>
    </div>
  )
}
