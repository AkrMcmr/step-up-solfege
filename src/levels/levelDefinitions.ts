export interface LevelDefinition {
  id: string
  order: number
  title: string
  description: string
  bpm: number
  totalBeats: number
  accentEvery: number
  /** 'eighth' doubles the effective click rate while keeping the displayed bpm musical */
  subdivision: 'quarter' | 'eighth'
  isAudible: (beatIndex: number, totalBeats: number) => boolean
  /** Score (0-100) required on this level to unlock the next one */
  unlockScore: number
  status: 'available' | 'comingSoon'
}

export const LEVELS: LevelDefinition[] = [
  {
    id: 'steady-quarter',
    order: 1,
    title: 'Lv.1 一定のテンポで叩く',
    description: 'クリックに合わせて四分音符を100回、正確なタイミングでタップしよう。すべての基礎になる練習です。',
    bpm: 90,
    totalBeats: 100,
    accentEvery: 4,
    subdivision: 'quarter',
    isAudible: () => true,
    unlockScore: 70,
    status: 'available',
  },
  {
    id: 'internal-pulse',
    order: 2,
    title: 'Lv.2 心の中でリズムをキープ',
    description: '最初は聞こえていたクリックが徐々に消えていきます。聞こえなくなっても同じテンポで叩き続けよう。',
    bpm: 90,
    totalBeats: 100,
    accentEvery: 4,
    subdivision: 'quarter',
    isAudible: (i, total) => i < Math.floor(total * 0.4) || i % 8 === 0,
    unlockScore: 70,
    status: 'available',
  },
  {
    id: 'steady-eighth',
    order: 3,
    title: 'Lv.3 倍速の8分音符',
    description: 'テンポ感を保ったまま、2倍の速さ（8分音符）で均等にタップしよう。',
    bpm: 80,
    totalBeats: 100,
    accentEvery: 8,
    subdivision: 'eighth',
    isAudible: () => true,
    unlockScore: 65,
    status: 'available',
  },
  {
    id: 'tempo-change',
    order: 4,
    title: 'Lv.4 テンポチェンジ',
    description: '遅いテンポ・速いテンポでも安定して叩けるようにトレーニングします。',
    bpm: 0,
    totalBeats: 0,
    accentEvery: 4,
    subdivision: 'quarter',
    isAudible: () => true,
    unlockScore: 0,
    status: 'comingSoon',
  },
  {
    id: 'rhythm-pattern',
    order: 5,
    title: 'Lv.5 リズムパターン再現',
    description: '「タンタン ウン タン」のような短いリズムパターンを聴いて、そのまま再現します。',
    bpm: 0,
    totalBeats: 0,
    accentEvery: 4,
    subdivision: 'quarter',
    isAudible: () => true,
    unlockScore: 0,
    status: 'comingSoon',
  },
  {
    id: 'syncopation',
    order: 6,
    title: 'Lv.6 シンコペーション',
    description: '裏拍や休符を含む、より複雑なリズムに挑戦します。',
    bpm: 0,
    totalBeats: 0,
    accentEvery: 4,
    subdivision: 'quarter',
    isAudible: () => true,
    unlockScore: 0,
    status: 'comingSoon',
  },
]

export function getLevel(id: string): LevelDefinition | undefined {
  return LEVELS.find((level) => level.id === id)
}

export function effectiveBpm(level: LevelDefinition): number {
  return level.subdivision === 'eighth' ? level.bpm * 2 : level.bpm
}
