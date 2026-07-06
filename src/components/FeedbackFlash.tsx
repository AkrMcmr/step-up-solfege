import type { Judgement } from '../scoring/types'

const LABELS: Record<Judgement, string> = {
  perfect: 'PERFECT',
  good: 'GOOD',
  ok: 'OK',
  miss: 'MISS',
}

interface FeedbackFlashProps {
  judgement: Judgement | null
  flashKey: number
}

export function FeedbackFlash({ judgement, flashKey }: FeedbackFlashProps) {
  if (!judgement) return null
  return (
    <div key={flashKey} className={`feedback-flash judgement-${judgement}`}>
      {LABELS[judgement]}
    </div>
  )
}
