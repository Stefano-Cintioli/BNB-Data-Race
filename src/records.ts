import type { Race } from './race.ts'

export type Best = { points: number; time: number }
const memory = new Map<string, string>()

// Private browsing can block either read or write. Keep retries useful in the
// current tab and never persist question text, replay data or display names.
function read(key: string) {
  try {
    return memory.get(key) ?? localStorage.getItem(key)
  } catch {
    return memory.get(key)
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
    memory.delete(key)
  } catch {
    memory.set(key, value)
  }
}

export function firstDrive() {
  const key = 'bnb-dash:hint'
  if (read(key)) return false
  save(key, 'seen')
  return true
}

export function recordBest(race: Race) {
  const mode = race.daily ?? (race.custom ? 'custom' : race.filter)
  const key = 'bnb-dash:best:' + mode
  const id = race.custom ? String(race.seed) : mode
  const current = { points: race.points, time: Number(race.elapsed.toFixed(2)) }
  try {
    const saved = JSON.parse(read(key) || 'null')
    if (
      saved?.id === id &&
      Number.isInteger(saved.points) &&
      saved.points >= 0 &&
      Number.isFinite(saved.time) &&
      saved.time > 0 &&
      (saved.points > current.points || (saved.points === current.points && saved.time <= current.time))
    ) {
      return { best: { points: saved.points, time: saved.time } as Best, improved: false }
    }
  } catch {
    // Replace a damaged record at the next finish.
  }
  save(key, JSON.stringify({ ...current, id }))
  return { best: current, improved: true }
}
