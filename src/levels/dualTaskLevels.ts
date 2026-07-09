export interface DualTaskLevel {
  id: string
  order: number
  title: string
  description: string
  /** Tempo of one grid pulse (not necessarily a musical quarter-note bpm). */
  pulseBpm: number
  gridSize: number
  handOnsets: number[]
  voiceOnsets: number[]
  targetNote: { name: string; frequency: number }
  /** Pattern repetitions in the live (scored) phase. */
  cycles: number
  /** Pattern repetitions played audibly (both parts) before the live attempt. */
  demoCycles: number
  unlockScore: number
  status: 'available' | 'comingSoon'
}

export const DUAL_TASK_LEVELS: DualTaskLevel[] = [
  {
    id: 'dual-beat-offbeat',
    order: 1,
    title: 'DT.1 拍と裏拍を同時に',
    description:
      '手は1・3拍目、声は2・4拍目の裏拍で「ド」を歌う。手と声を別々のタイミングで独立して動かす基本ドリル。',
    pulseBpm: 168,
    gridSize: 8,
    handOnsets: [0, 4],
    voiceOnsets: [3, 7],
    targetNote: { name: 'ド (C4)', frequency: 261.63 },
    cycles: 16,
    demoCycles: 2,
    unlockScore: 60,
    status: 'available',
  },
  {
    id: 'dual-polyrhythm-4-3',
    order: 2,
    title: 'DT.2 4拍 vs 3連(ポリリズム)',
    description:
      '手は4分音符4つ、声は3連の3つを同じ長さの中で歌う。手足(手と声)が引き込まれやすい古典的なポリリズムに挑戦。',
    pulseBpm: 144,
    gridSize: 12,
    handOnsets: [0, 3, 6, 9],
    voiceOnsets: [0, 4, 8],
    targetNote: { name: 'ド (C4)', frequency: 261.63 },
    cycles: 8,
    demoCycles: 2,
    unlockScore: 55,
    status: 'available',
  },
  {
    id: 'dual-melody',
    order: 3,
    title: 'DT.3 旋律を歌いながら叩く',
    description: '声のパートが単音の保持ではなく簡単な旋律になります。',
    pulseBpm: 0,
    gridSize: 0,
    handOnsets: [],
    voiceOnsets: [],
    targetNote: { name: '-', frequency: 0 },
    cycles: 0,
    demoCycles: 0,
    unlockScore: 0,
    status: 'comingSoon',
  },
]

export function getDualTaskLevel(id: string): DualTaskLevel | undefined {
  return DUAL_TASK_LEVELS.find((level) => level.id === id)
}
