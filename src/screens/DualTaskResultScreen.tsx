import type { DualTaskResult } from '../scoring/types'
import { getDualTaskLevel } from '../levels/dualTaskLevels'

interface DualTaskResultScreenProps {
  levelId: string
  result: DualTaskResult
  onRetry: () => void
  onHome: () => void
}

export function DualTaskResultScreen({ levelId, result, onRetry, onHome }: DualTaskResultScreenProps) {
  const level = getDualTaskLevel(levelId)
  const cleared = level ? result.overallScore >= level.unlockScore : false

  return (
    <div className="screen result-screen">
      <h2>{level?.title ?? '結果'}</h2>
      <div className={`grade-badge grade-${result.overallGrade}`}>{result.overallGrade}</div>
      <p className="score-line">総合 {result.overallScore} 点</p>
      {cleared ? (
        <p className="cleared-line">クリア！次のレベルが解放されました。</p>
      ) : (
        <p className="retry-line">もう一度挑戦してみよう。</p>
      )}

      <div className="dual-result-grid">
        <div className="dual-result-card">
          <h3>✋ 手のリズム</h3>
          <p className="dual-result-score">{result.hand.score} 点</p>
          <p className="dual-result-detail">
            平均ズレ {result.hand.averageAbsDeltaMs.toFixed(0)}ms ・ Miss {result.hand.misses}
          </p>
        </div>
        <div className="dual-result-card">
          <h3>🎤 声のリズム</h3>
          <p className="dual-result-score">{result.voiceRhythm.score} 点</p>
          <p className="dual-result-detail">
            平均ズレ {result.voiceRhythm.averageAbsDeltaMs.toFixed(0)}ms ・ Miss {result.voiceRhythm.misses}
          </p>
        </div>
        <div className="dual-result-card">
          <h3>🎵 声の音程</h3>
          <p className="dual-result-score">{result.voicePitch.score} 点</p>
          <p className="dual-result-detail">
            平均ズレ {result.voicePitch.averageAbsDeltaCents.toFixed(0)}cent ・ Miss {result.voicePitch.misses}
          </p>
        </div>
      </div>

      <p className="training-hint">
        3つのスコアに大きな差があれば、それが「同時に行うと崩れやすい部分」です。まずはその部分を単独練習してから、また挑戦してみましょう。
      </p>

      <div className="result-actions">
        <button type="button" className="primary-button" onClick={onRetry}>
          もう一度
        </button>
        <button type="button" onClick={onHome}>
          レベル選択へ
        </button>
      </div>
    </div>
  )
}
