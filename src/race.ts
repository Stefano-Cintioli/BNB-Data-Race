import { unpackCustom, playerLabel, type CustomQuestion } from './custom.ts'
import { categories, questions, bonusQuestions, type Question, type Category } from './data/questions.ts'

export type Filter = 'All Mix' | Category
export type Lane = 0 | 1
export const filters: Filter[] = ['All Mix', ...categories]
export const gateCount = 8
export const approach = 5.1
export const nearWindow = 0.6
export const finalLapStart = 5 // Gates 6 to 8, zero-based
const nearKick = 0.32
const slowdown = 0.68
export const segment = 7.5
export const penalty = (segment - approach) * (1 / slowdown - 1)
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

export function dailyRace(now = new Date()) {
  const daily = now.toISOString().slice(0, 10)
  return { daily, seed: Number(daily.replaceAll('-', '')), filter: 'All Mix' as const }
}

export type Course = { daily?: string; custom?: string; legacy?: true }
type PlayerGate = CustomQuestion & {
  id: string
  category: 'Player question'
  source: typeof playerLabel
}

function validDay(day: string, seed: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const date = new Date(day)
  return (
    Number.isFinite(date.getTime()) && date.toISOString().startsWith(day) && dailyRace(date).seed === seed
  )
}

// Two URL-safe digits per switch. Version 1 keeps the original timing for
// both drivers in old challenges. Version 2 adds the sprint and speed kick.
const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const units = 50
const maxMoves = 64

function approachPace(index: number, legacy?: true) {
  if (legacy || index < finalLapStart) return 1
  // Two additional replay samples per gate in the last 0.6 seconds.
  // These steps keep both edges of the bonus window exactly representable.
  return 1 + ((index - finalLapStart + 1) * 2) / (units * nearWindow)
}

function windowSample(index: number, legacy?: true) {
  return Math.round((approach - nearWindow * approachPace(index, legacy)) * units)
}

function encode(moves: number[], legacy?: true) {
  // Pair cancellations preserve the lane at both the bonus window and
  // the crossing, even for drivers who switch hundreds of times.
  if (moves.length > maxMoves) {
    const reduced: number[] = []
    const group = (n: number) => {
      const sector = Math.floor(n / (segment * units))
      const sample = n % (segment * units)
      if (sample >= approach * units) return 2 * (sector + 1)
      return 2 * sector + Number(sector >= 2 && sample >= windowSample(sector, legacy))
    }
    for (const n of moves) {
      if (reduced.length && group(reduced[reduced.length - 1]) === group(n)) reduced.pop()
      else reduced.push(n)
    }
    moves = reduced
  }
  return (legacy ? '1' : '2') + moves.map((n) => digits[n >> 6] + digits[n & 63]).join('')
}

function decode(value: string) {
  if (value.length > 1 + 2 * maxMoves || !/^[12](?:[A-Za-z0-9_-]{2})*$/.test(value)) return
  const moves: number[] = []
  for (let i = 1; i < value.length; i += 2) {
    const n = digits.indexOf(value[i]) * 64 + digits.indexOf(value[i + 1])
    if (n >= lap * units || n <= (moves.at(-1) ?? -1)) return
    moves.push(n)
  }
  return moves
}

type SeededChallenge = Course & {
  seed: number
  filter: Filter
  challenger: string
}

export type Challenge = SeededChallenge &
  ({ moves: number[]; score: number; time: number; points: number } | { moves?: undefined })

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
  if (p.has('custom')) {
    const custom = one('custom')
    if (p.has('category') || p.has('daily') || !unpackCustom(custom)) return challenge
    challenge.custom = custom
  } else if (!p.has('category') && validDay(one('daily'), challenge.seed)) {
    challenge.daily = one('daily')
  }
  const ghost = one('ghost')
  const moves = decode(ghost)
  // Old links and bad replays still start a normal seeded race. Recompute
  // the claimed result to catch corruption or a changed question bank.
  if (
    moves &&
    (filter || !p.has('category')) &&
    /^[0-8]$/.test(score) &&
    /^\d{1,3}(?:\.\d{1,2})?$/.test(time)
  ) {
    const course = ghost.startsWith('1') ? { ...challenge, legacy: true as const } : challenge
    const check = new Race(course.seed, course.filter, moves, course)
    check.tick(90)
    const elapsed = Number(check.elapsed.toFixed(2))
    if (check.score === Number(score) && elapsed === Number(time)) {
      return { ...course, moves, score: check.score, time: elapsed, points: check.points }
    }
  }
  return challenge
}

export function challengeUrl(base: string, race: Race, name: string) {
  const url = new URL(base)
  url.hash = ''
  const query = new URLSearchParams({ seed: String(race.seed) })
  if (race.filter !== 'All Mix') query.set('category', race.filter)
  if (race.daily) query.set('daily', race.daily)
  if (race.custom) query.set('custom', race.custom)
  const challenger = cleanName(name)
  if (challenger) query.set('challenger', challenger)
  query.set('score', String(race.score))
  query.set('time', race.elapsed.toFixed(2))
  if (race.done) query.set('ghost', encode(race.moves, race.legacy))
  url.search = query.toString()
  return url.href
}

export class Race {
  seed: number
  filter: Filter
  gates: (Question | PlayerGate)[]
  daily?: string
  custom?: string
  readonly legacy?: true
  points = 0
  lastPoints = 0
  nearMiss = false
  nearMisses = 0
  private windowLane?: Lane
  private lastImpact = -Infinity
  private throttle = 0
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
  private splits = [{ distance: 0, elapsed: 0, speed: 1 }]
  get speed() {
    return this.splits[this.splits.length - 1].speed
  }
  private changeSpeed(speed: number) {
    this.splits.push({ distance: this.distance, elapsed: this.elapsed, speed })
  }

  // Compare both drivers at the trailing car's position. A distance divided
  // by current speed would jump on boosts and lose the gap at the finish.
  private timeAt(distance: number) {
    let i = this.splits.length - 1
    while (i > 0 && this.splits[i].distance > distance) i--
    const split = this.splits[i]
    return split.elapsed + (distance - split.distance) / split.speed
  }
  get ghostGap() {
    if (!this.ghost) return
    const marker = Math.min(this.distance, this.ghost.distance)
    return this.ghost.timeAt(marker) - this.timeAt(marker)
  }
  rivalTimes: number[]

  constructor(seed: number, filter: Filter, playback?: number[], course: Course = {}) {
    this.playback = playback
    this.legacy = course.legacy
    this.seed = seed
    this.filter = filter
    this.gates = draw(seed, filter)
    const items = course.custom && unpackCustom(course.custom)
    if (items && filter === 'All Mix') {
      this.custom = course.custom
      items.forEach((item, i) => {
        this.gates[i] = { ...item, id: 'player-' + i, category: 'Player question', source: playerLabel }
      })
    } else if (course.daily && filter === 'All Mix' && validDay(course.daily, seed)) {
      this.daily = course.daily
    }
    const rng = generator(seed)
    this.rivalTimes = [55 + rng(), 58 + rng(), 62 + rng()]
  }

  get impactAge() {
    return this.elapsed - this.lastImpact
  }
  get closeWindow() {
    return this.windowLane !== undefined && !this.answered
  }

  // Gate distance is the stable replay clock. Integrate the throttle separately
  // so road motion and the speedometer accelerate without cutting reading time.
  private get rolling() {
    return Math.max(0, this.distance - this.throttle / 8)
  }
  get travel() {
    const d = this.rolling
    return 0.8 * (d + 1.2 * Math.expm1(-d / 1.2)) + 0.005 * Math.max(0, d - 10) ** 2
  }
  get velocity() {
    const d = this.rolling
    return this.throttle * (0.8 * (1 - Math.exp(-d / 1.2)) + 0.01 * Math.max(0, d - 10))
  }

  get index() {
    return Math.min(gateCount - 1, Math.floor(this.distance / segment))
  }
  get readingTime() {
    return approach / approachPace(this.index, this.legacy)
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

  // The first-drive hint allows practice without starting the race clock.
  easeSteering(seconds: number) {
    this.steering += (this.lane - this.steering) * (1 - Math.exp(-seconds * 23))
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
      const windowStart =
        this.index >= 2 && crossing && this.windowLane === undefined
          ? this.index * segment + windowSample(this.index, this.legacy) / units
          : Infinity
      const target = Math.min(move, boundary, windowStart)
      const dt = (target - this.distance) / this.speed
      const step = Math.min(dt, seconds)
      this.easeSteering(step)
      this.throttle += (this.speed - this.throttle) * (1 - Math.exp(-step * 8))
      this.elapsed += step
      this.distance += step * this.speed
      seconds -= step
      if (dt - step > 1e-10) break
      this.distance = target
      if (target === windowStart) this.windowLane = this.lane
      if (target < boundary) continue
      if (crossing) {
        const right = this.lane === this.gates[this.index].correct
        this.choices.push(this.lane)
        this.score += Number(right)
        this.streak = right ? this.streak + 1 : 0
        this.best = Math.max(this.streak, this.best)
        this.lastImpact = this.elapsed
        this.nearMiss = right && this.windowLane !== undefined && this.windowLane !== this.lane
        this.nearMisses += Number(this.nearMiss)
        this.lastPoints = right ? Math.round(100 * this.multiplier) + (this.nearMiss ? 50 : 0) : 0
        this.points += this.lastPoints
        // The kick lasts only for this gate's exit. It moves the car ahead
        // of rivals without taking any time away from the next question.
        const kick = this.nearMiss && !this.legacy ? nearKick : 0
        this.changeSpeed(right ? 1 + 0.42 * this.multiplier + kick : slowdown)
      } else {
        this.changeSpeed(approachPace(this.index, this.legacy))
        this.windowLane = undefined
      }
    }
  }
}
