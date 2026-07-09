import { LEVELS } from '../levels/levelDefinitions'
import { DUAL_TASK_LEVELS } from '../levels/dualTaskLevels'
import type { ProgressState } from '../state/useProgress'
import { LevelCard } from '../components/LevelCard'

interface HomeScreenProps {
  progress: ProgressState
  isUnlocked: (levels: { id: string; order: number }[], order: number) => boolean
  onSelectLevel: (levelId: string) => void
  onSelectDualTaskLevel: (levelId: string) => void
}

export function HomeScreen({
  progress,
  isUnlocked,
  onSelectLevel,
  onSelectDualTaskLevel,
}: HomeScreenProps) {
  return (
    <div className="screen home-screen">
      <header className="home-header">
        <h1>Step Up Solfège</h1>
        <p className="subtitle">リズム感を、基礎の基礎から百本ノックで鍛える。</p>
      </header>

      <section>
        <h2 className="section-title">リズムの基礎</h2>
        <div className="level-list">
          {LEVELS.map((level) => (
            <LevelCard
              key={level.id}
              level={level}
              unlocked={isUnlocked(LEVELS, level.order)}
              progress={progress[level.id]}
              onSelect={() => onSelectLevel(level.id)}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">デュアルタスク：手と声を同時に</h2>
        <p className="section-hint">
          歌いながらリズムを叩くなど、2つのことを同時に行う練習。マイクを使用します。
        </p>
        <div className="level-list">
          {DUAL_TASK_LEVELS.map((level) => (
            <LevelCard
              key={level.id}
              level={level}
              unlocked={isUnlocked(DUAL_TASK_LEVELS, level.order)}
              progress={progress[level.id]}
              onSelect={() => onSelectDualTaskLevel(level.id)}
            />
          ))}
        </div>
      </section>
    </div>
  )
}
