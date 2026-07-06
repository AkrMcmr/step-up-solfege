import { useCallback, useEffect, useState } from 'react'
import { LEVELS } from '../levels/levelDefinitions'

export interface LevelProgress {
  bestScore: number
  cleared: boolean
  attempts: number
}

export type ProgressState = Record<string, LevelProgress>

const STORAGE_KEY = 'step-up-solfege:progress'

function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as ProgressState) : {}
  } catch {
    return {}
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  }, [progress])

  const recordResult = useCallback((levelId: string, score: number, unlockScore: number) => {
    setProgress((prev) => {
      const existing = prev[levelId] ?? { bestScore: 0, cleared: false, attempts: 0 }
      return {
        ...prev,
        [levelId]: {
          bestScore: Math.max(existing.bestScore, score),
          cleared: existing.cleared || score >= unlockScore,
          attempts: existing.attempts + 1,
        },
      }
    })
  }, [])

  const isUnlocked = useCallback(
    (levelOrder: number) => {
      if (levelOrder <= 1) return true
      const previousLevel = LEVELS.find((level) => level.order === levelOrder - 1)
      if (!previousLevel) return true
      return progress[previousLevel.id]?.cleared ?? false
    },
    [progress],
  )

  return { progress, recordResult, isUnlocked }
}
