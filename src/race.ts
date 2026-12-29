import { categories, questions, bonusQuestions, type Question, type Category } from './data/questions.ts'

export type Filter = 'All Mix' | Category
export type Lane = 0 | 1
export const filters: Filter[] = ['All Mix', ...categories]
export const gateCount = 8
export const approach = 5.1
export const segment = 7.5
export const lap = segment * gateCount
export const placeNames = ['1st', '2nd', '3rd', '4th']
export const freshSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]

// Mulberry32. Keep all random race decisions separate from visual effects.
function generator(seed: number) {
  return () => {
    let x = (seed = (seed + 0x6d2b79f5) | 0)
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

export function draw(seed: number, filter: Filter) {
  const random = generator(seed)
  function shuffle<T>(list: T[]) {
    const copy = list.slice()
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
  }
  let gates: Question[]
  if (filter === 'All Mix') {
    const groups = shuffle(categories.map((c) => shuffle(questions.filter((q) => q.category === c))))
    gates = shuffle([...groups.map((g) => g[0]), ...groups.slice(0, 3).map((g) => g[1])])
  } else {
    gates = shuffle([...questions, ...bonusQuestions].filter((q) => q.category === filter)).slice(
      0,
      gateCount,
    )
  }
  return gates.map((q): Question =>
    random() < 0.5
      ? q
      : {
          ...q,
          answers: [q.answers[1], q.answers[0]],
          correct: q.correct === 0 ? 1 : 0,
        },
  )
}

// Version 1 stores each lane change as two URL-safe digits. Distance units
// keep gate crossings exact and let the same simulation reproduce all boosts.
const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const units = 50
const maxMoves = 64

function encode(moves: number[]) {
  // With unusually heavy steering, keep the last decisive change per gate.
  // Pair cancellations preserve the lane at every crossing.
  if (moves.length > maxMoves) {
    const reduced: number[] = []
    const group = (n: number) => Math.floor((n - Math.round(approach * units)) / (segment * units))
    for (const n of moves) {
      if (reduced.length && group(reduced[reduced.length - 1]) === group(n)) reduced.pop()
      else reduced.push(n)
    }
    moves = reduced
  }
  return '1' + moves.map((n) => digits[n >> 6] + digits[n & 63]).join('')
}

function decode(value: string) {
  if (value.length > 1 + 2 * maxMoves || !/^1(?:[A-Za-z0-9_-]{2})*$/.test(value)) return
  const moves: number[] = []
  for (let i = 1; i < value.length; i += 2) {
    const n = digits.indexOf(value[i]) * 64 + digits.indexOf(value[i + 1])
    if (n >= lap * units || n <= (moves.at(-1) ?? -1)) return
    moves.push(n)
  }
  return moves
}

type SeededChallenge = {
  seed: number
  filter: Filter
  challenger: string
}

export type Challenge = SeededChallenge &
  ({ moves: number[]; score: number; time: number } | { moves?: undefined })

function cleanName(input: string) {
  const text = input
    .slice(0, 96)
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N} ._'&-]/gu, '')
    .replace(/ +/g, ' ')
    .trim()
  return Array.from(text).slice(0, 22).join('').trim()
}

export function readChallenge(search: string): Challenge | undefined {
  const p = new URLSearchParams(search)
  const one = (key: string) => {
    const values = p.getAll(key)
    return values.length === 1 ? values[0] : ''
  }
  const seed = one('seed')
  if (!/^\d{1,10}$/.test(seed) || Number(seed) > 0xffffffff) return
  const score = one('score')
  const time = one('time')
  const category = one('category')
  const filter = filters.find((f) => f === category)
  const challenge: SeededChallenge = {
    seed: Number(seed),
    filter: filter ?? 'All Mix',
    challenger: cleanName(one('challenger')) || 'a friend',
  }
  const moves = decode(one('ghost'))
  // Old links and bad replays still start a normal seeded race. Recompute
  // the claimed result to catch corruption or a changed question bank.
  if (
    moves &&
    (filter || !p.has('category')) &&
    /^[0-8]$/.test(score) &&
    /^\d{1,3}(?:\.\d{1,2})?$/.test(time)
  ) {
    const check = new Race(challenge.seed, challenge.filter, moves)
    check.tick(90)
    const elapsed = Number(check.elapsed.toFixed(2))
    if (check.score === Number(score) && elapsed === Number(time)) {
      return { ...challenge, moves, score: check.score, time: elapsed }
    }
  }
  return challenge
}

export function challengeUrl(base: string, race: Race, name: string) {
  const url = new URL(base)
  url.hash = ''
  const query = new URLSearchParams({ seed: String(race.seed) })
  if (race.filter !== 'All Mix') query.set('category', race.filter)
  const challenger = cleanName(name)
  if (challenger) query.set('challenger', challenger)
  query.set('score', String(race.score))
  query.set('time', race.elapsed.toFixed(2))
  if (race.done) query.set('ghost', encode(race.moves))
  url.search = query.toString()
  return url.href
}

export class Race {
  seed: number
  filter: Filter
  gates: Question[]
  elapsed = 0
  distance = 0
  private currentLane: Lane = 0
  private playback?: number[]
  private cursor = 0
  moves: number[] = []
  ghost?: Race

  get lane() {
    return this.currentLane
  }
  set lane(next: Lane) {
    if (next === this.currentLane || this.done) return
    this.currentLane = next
    // Collapse two switches within the same position sample.
    const n = Math.floor(this.distance * units + 1e-9)
    if (this.moves.at(-1) === n) this.moves.pop()
    else this.moves.push(n)
  }
  steering = 0
  streak = 0
  best = 0
  score = 0
  choices: Lane[] = []
  speed = 1
  rivalTimes: number[]

  constructor(seed: number, filter: Filter, playback?: number[]) {
    this.playback = playback
    this.seed = seed
    this.filter = filter
    this.gates = draw(seed, filter)
    const rng = generator(seed)
    this.rivalTimes = [55 + rng(), 58 + rng(), 62 + rng()]
  }

  get index() {
    return Math.min(gateCount - 1, Math.floor(this.distance / segment))
  }
  get progress() {
    return (this.distance - this.index * segment) / approach
  }
  get answered() {
    return this.choices.length > this.index
  }
  get done() {
    return this.distance >= lap
  }
  get multiplier() {
    return 1 + 0.2 * Math.min(5, Math.max(0, this.streak - 1))
  }

  // Each rival has its own pace and surges, arriving exactly at its target lap time.
  rival(i: number) {
    const t = this.elapsed / this.rivalTimes[i]
    return t * lap + (1 - t) * (1.85 - i * 0.55) + Math.sin(t * Math.PI) * Math.sin(t * 21 + i * 2) * 0.55
  }
  get position() {
    return this.rivalTimes.filter((_, i) => this.rival(i) > this.distance).length
  }

  // Split frames at gate and sector boundaries so score and time don't depend on FPS.
  tick(seconds: number) {
    this.ghost?.tick(seconds)
    while (seconds > 0 && !this.done) {
      const move = (this.playback?.[this.cursor] ?? Infinity) / units
      if (move <= this.distance) {
        this.currentLane = this.lane === 0 ? 1 : 0
        this.cursor++
        continue
      }
      const crossing = !this.answered
      const boundary = this.index * segment + (crossing ? approach : segment)
      const target = Math.min(move, boundary)
      const dt = (target - this.distance) / this.speed
      const step = Math.min(dt, seconds)
      this.steering += (this.lane - this.steering) * (1 - Math.exp(-step * 13))
      this.elapsed += step
      this.distance += step * this.speed
      seconds -= step
      if (dt - step > 1e-10) break
      this.distance = target
      if (target < boundary) continue
      if (crossing) {
        const right = this.lane === this.gates[this.index].correct
        this.choices.push(this.lane)
        this.score += Number(right)
        this.streak = right ? this.streak + 1 : 0
        this.best = Math.max(this.streak, this.best)
        this.speed = right ? 1 + 0.42 * this.multiplier : 0.68
      } else {
        this.speed = 1
      }
    }
  }
}
