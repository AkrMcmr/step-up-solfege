import { useState } from 'react'
import { HomeScreen } from './screens/HomeScreen'
import { TrainingScreen } from './screens/TrainingScreen'
import { ResultScreen } from './screens/ResultScreen'
import { DualTaskTrainingScreen } from './screens/DualTaskTrainingScreen'
import { DualTaskResultScreen } from './screens/DualTaskResultScreen'
import { useProgress } from './state/useProgress'
import type { DualTaskResult, ScoreSummary } from './scoring/types'
import './App.css'

type Screen =
  | { name: 'home' }
  | { name: 'training'; levelId: string }
  | { name: 'result'; levelId: string; summary: ScoreSummary }
  | { name: 'dualTraining'; levelId: string }
  | { name: 'dualResult'; levelId: string; result: DualTaskResult }

function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const { progress, recordResult, isUnlocked } = useProgress()

  return (
    <div className="app">
      {screen.name === 'home' && (
        <HomeScreen
          progress={progress}
          isUnlocked={isUnlocked}
          onSelectLevel={(levelId) => setScreen({ name: 'training', levelId })}
          onSelectDualTaskLevel={(levelId) => setScreen({ name: 'dualTraining', levelId })}
        />
      )}
      {screen.name === 'training' && (
        <TrainingScreen
          levelId={screen.levelId}
          onQuit={() => setScreen({ name: 'home' })}
          onFinish={(summary, unlockScore) => {
            recordResult(screen.levelId, summary.score, unlockScore)
            setScreen({ name: 'result', levelId: screen.levelId, summary })
          }}
        />
      )}
      {screen.name === 'result' && (
        <ResultScreen
          levelId={screen.levelId}
          summary={screen.summary}
          onRetry={() => setScreen({ name: 'training', levelId: screen.levelId })}
          onHome={() => setScreen({ name: 'home' })}
        />
      )}
      {screen.name === 'dualTraining' && (
        <DualTaskTrainingScreen
          levelId={screen.levelId}
          onQuit={() => setScreen({ name: 'home' })}
          onFinish={(result, unlockScore) => {
            recordResult(screen.levelId, result.overallScore, unlockScore)
            setScreen({ name: 'dualResult', levelId: screen.levelId, result })
          }}
        />
      )}
      {screen.name === 'dualResult' && (
        <DualTaskResultScreen
          levelId={screen.levelId}
          result={screen.result}
          onRetry={() => setScreen({ name: 'dualTraining', levelId: screen.levelId })}
          onHome={() => setScreen({ name: 'home' })}
        />
      )}
    </div>
  )
}

export default App
