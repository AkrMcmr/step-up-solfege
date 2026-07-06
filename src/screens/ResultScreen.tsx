import type { ScoreSummary } from '../scoring/types'
import { getLevel } from '../levels/levelDefinitions'

interface ResultScreenProps {
  levelId: string
  summary: ScoreSummary
  onRetry: () => void
  onHome: () => void
}

export function ResultScreen({ levelId, summary, onRetry, onHome }: ResultScreenProps) {
  const level = getLevel(levelId)
  const cleared = level ? summary.score >= level.unlockScore : false

  return (
    <div className="screen result-screen">
      <h2>{level?.title ?? '結果'}</h2>
      <div className={`grade-badge grade-${summary.grade}`}>{summary.grade}</div>
      <p className="score-line">{summary.score} 点</p>
      {cleared ? (
        <p className="cleared-line">クリア！次のレベルが解放されました。</p>
      ) : (
        <p className="retry-line">もう一度挑戦してみよう。</p>
      )}

      <dl className="stat-grid">
        <div>
          <dt>Perfect</dt>
          <dd>{summary.perfectCount}</dd>
        </div>
        <div>
          <dt>Good</dt>
          <dd>{summary.goodCount}</dd>
        </div>
        <div>
          <dt>OK</dt>
          <dd>{summary.okCount}</dd>
        </div>
        <div>
          <dt>Miss</dt>
          <dd>{summary.misses}</dd>
        </div>
        <div>
          <dt>平均ズレ</dt>
          <dd>{summary.averageAbsDeltaMs.toFixed(1)} ms</dd>
        </div>
        <div>
          <dt>安定度(σ)</dt>
          <dd>{summary.deviationMs.toFixed(1)} ms</dd>
        </div>
      </dl>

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
