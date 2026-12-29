import assert from 'node:assert/strict'
import test from 'node:test'
import { bonusQuestions, categories, questions } from '../src/data/questions.ts'
import { Race, challengeUrl, draw, filters, readChallenge } from '../src/race.ts'

test('25 starter questions and enough unique gates for each category', () => {
  const bank = [...questions, ...bonusQuestions]
  assert.equal(categories.length, 5)
  assert.equal(questions.length, 25)
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length)
  for (const category of categories) {
    assert.equal(questions.filter((q) => q.category === category).length, 5)
    assert.ok(bank.filter((q) => q.category === category).length >= 8)
  }
  for (const q of bank) {
    assert.ok(q.prompt && q.answers[q.correct] && q.explanation && q.source && q.date)
    assert.notEqual(q.answers[0], q.answers[1])
  }
})

test('seeds reproduce gate order, lane labels and correct answers for every filter', () => {
  const answers = new Map([...questions, ...bonusQuestions].map((q) => [q.id, q.answers[q.correct]]))
  for (const filter of filters) {
    const gates = draw(42, filter)
    assert.equal(gates.length, 8)
    assert.equal(new Set(gates.map((q) => q.id)).size, 8)
    assert.deepEqual(
      new Set(gates.map((q) => q.category)),
      new Set(filter === 'All Mix' ? categories : [filter]),
    )
    assert.notDeepEqual(gates, draw(43, filter))
    assert.deepEqual(gates, draw(42, filter))
    for (const q of gates) assert.equal(q.answers[q.correct], answers.get(q.id))
  }
})

function finish(pattern, fps = 60) {
  const race = new Race(12345, 'RWA & Stablecoins')
  for (let frame = 0; !race.done && frame < fps * 90; frame++) {
    const correct = race.gates[race.index].correct
    race.lane = pattern[race.index] === '1' ? correct : 1 - correct
    race.tick(1 / fps)
  }
  assert.ok(race.done)
  assert.equal(race.choices.length, 8)
  return race
}

test('boosts beat three rivals, mistakes slow the car and reset the streak', () => {
  const winner = finish('11111111')
  const mixed = finish('11101001')
  const last = finish('00000000')
  assert.equal(winner.position, 0)
  assert.equal(winner.multiplier, 2)
  assert.equal(last.position, 3)
  assert.ok(winner.elapsed < mixed.elapsed && mixed.elapsed < last.elapsed)
  assert.deepEqual([mixed.score, mixed.best, mixed.streak], [5, 3, 1])
})

test('finish times and results are independent of frame rate', () => {
  const normal = finish('01110100')
  for (const fps of [1, 30, 144]) {
    const race = finish('01110100', fps)
    assert.ok(Math.abs(race.elapsed - normal.elapsed) < 1e-8)
    assert.deepEqual(race.choices, normal.choices)
    assert.equal(race.position, normal.position)
  }
})

test('challenge links preserve the race and safely encode the display name', () => {
  const race = finish('10111110')
  const url = new URL(challengeUrl('https://example.org/?old=1#old', race, ' Zoë & Max '))
  assert.equal(url.hash, '')
  assert.ok(!url.searchParams.has('old'))
  const challenge = readChallenge(url.search)
  assert.deepEqual(challenge, {
    seed: race.seed,
    filter: race.filter,
    challenger: 'Zoë & Max',
    moves: race.moves,
    score: 6,
    points: race.points,
    time: Number(race.elapsed.toFixed(2)),
  })
  assert.deepEqual(draw(challenge.seed, challenge.filter), race.gates)
  assert.equal(readChallenge('?seed=-1'), undefined)
  assert.equal(readChallenge('?seed=0').challenger, 'a friend')
})

test('the first gate registers at the same instant across refresh rates', () => {
  for (const fps of [30, 60, 120]) {
    const race = new Race(5, 'All Mix')
    for (let i = 0; i < Math.round(5.1 * fps); i++) race.tick(1 / fps)
    assert.deepEqual(race.choices, [0])
  }
})

test('ghost keeps lane changes, timing and gate outcomes across different frame rates', () => {
  const recorded = new Race(0, 'All Mix')
  for (let i = 0; i < 4200 && !recorded.done; i++) {
    if (i % 170 === 87 || i === 306) recorded.lane = 1 - recorded.lane
    recorded.tick(1 / 60)
  }
  const link = new URL(challengeUrl('https://example.org/', recorded, ''))
  const { moves } = readChallenge(link.search)
  assert.deepEqual(moves, recorded.moves)
  const player = new Race(0, 'All Mix')
  player.ghost = new Race(0, 'All Mix', moves)
  for (let i = 0; i < 70 * 30; i++) player.tick(1 / 30)
  assert.deepEqual(player.ghost.choices, recorded.choices)
  assert.ok(Math.abs(player.ghost.elapsed - recorded.elapsed) < 1e-9)
  assert.equal(player.position, finishSolo(0).position)

  function finishSolo(seed) {
    const run = new Race(seed, 'All Mix')
    run.tick(90)
    return run
  }
})

test('all gate combinations including last-moment changes produce valid replays', () => {
  for (let mask = 0; mask < 256; mask++) {
    const race = new Race(mask, 'All Mix')
    for (let i = 0; i < 8; i++) {
      race.tick(race.readingTime - 0.001)
      race.lane = (mask >> i) & 1
      race.tick(0.001)
      race.lane = 1 - race.lane
      race.tick(2.4 / race.speed)
    }
    assert.ok(race.done)
    const url = new URL(challengeUrl('https://example.org/', race, ''))
    const challenge = readChallenge(url.search)
    assert.ok(challenge.moves)
    const ghost = new Race(mask, challenge.filter, challenge.moves)
    ghost.tick(90)
    assert.deepEqual(ghost.choices, race.choices)
    assert.equal(ghost.points, race.points)
    assert.ok(Math.abs(ghost.elapsed - race.elapsed) < 1e-8)
    assert.ok(url.href.length < 105)
  }
})

test('heavy steering is bounded while keeping every gate decision', () => {
  const race = new Race(997, 'AI Agents Onchain')
  while (!race.done) {
    race.lane = 1 - race.lane
    race.tick(1 / 30)
  }
  const link = new URL(challengeUrl('https://example.org/', race, 'A'))
  assert.ok(link.searchParams.get('ghost').length < 24)
  const { moves } = readChallenge(link.search)
  assert.ok(moves)
  const replay = new Race(race.seed, race.filter, moves)
  replay.tick(90)
  assert.deepEqual(replay.choices, race.choices)
  assert.equal(replay.points, race.points)
})

test('malformed replays gracefully retain the seeded challenge', () => {
  const url = new URL(challengeUrl('https://example.org/', finish('10110101'), 'Sam'))
  const good = url.searchParams.get('ghost')
  for (const bad of ['', '0ABC', '1A', '1__', '1AAABAA', '1AAAA', '1###', '1' + 'AA'.repeat(65)]) {
    url.searchParams.set('ghost', bad)
    const challenge = readChallenge(url.search)
    assert.equal(challenge.seed, 12345)
    assert.equal(challenge.filter, 'RWA & Stablecoins')
    assert.equal(challenge.moves, undefined)
    assert.equal(challenge.score, undefined)
    assert.equal(challenge.time, undefined)
  }
  url.searchParams.set('ghost', good)
  assert.equal(readChallenge(url.search + '&ghost=' + good).moves, undefined)
  url.searchParams.set('time', '1.00')
  const seeded = { seed: 12345, filter: 'RWA & Stablecoins', challenger: 'Sam' }
  assert.deepEqual(readChallenge(url.search), seeded)
  url.searchParams.delete('ghost')
  assert.deepEqual(readChallenge(url.search), seeded)
})

test('challenge query accepts only bounded decimal values and safe display names', () => {
  for (const bad of ['1e3', '0xff', '-1', '4294967296', '1&seed=1', '%20', '123.0']) {
    assert.equal(readChallenge('?seed=' + bad), undefined)
  }
  assert.deepEqual(
    readChallenge('?seed=2&category=bogus&time=Infinity&score=1e0&challenger=%00%3CZoë%3E%E2%80%AE'),
    {
      seed: 2,
      filter: 'All Mix',
      challenger: 'Zoë',
    },
  )
  assert.equal(readChallenge('?seed=0&challenger=' + 'z'.repeat(300)).challenger.length, 22)
})
