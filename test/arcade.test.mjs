import assert from 'node:assert/strict'
import test from 'node:test'
import {
  Race,
  approach,
  challengeUrl,
  dailyRace,
  draw,
  nearWindow,
  penalty,
  readChallenge,
  segment,
} from '../src/race.ts'
import { packCustom, playerLabel } from '../src/custom.ts'
import { firstDrive, recordBest } from '../src/records.ts'

function gate(race, outcome) {
  const lane = race.gates[race.index].correct
  race.lane = outcome === 'correct' ? lane : 1 - lane
  race.tick(approach - nearWindow)
  if (outcome === 'late') race.lane = lane
  race.tick(nearWindow)
  assert.equal(race.impactAge, 0)
  race.tick((segment - approach) / race.speed)
}

test('daily course changes at midnight UTC, independently of local time or selected category', () => {
  const course = dailyRace(new Date('2026-11-14T00:00:00Z'))
  assert.deepEqual(course, { seed: 20261114, daily: '2026-11-14', filter: 'All Mix' })
  assert.deepEqual(course, dailyRace(new Date('2026-11-13T19:00:00-05:00')))
  assert.notEqual(course.seed, dailyRace(new Date('2026-11-14T00:00:00+01:00')).seed)
  const race = new Race(course.seed, 'All Mix', undefined, course)
  race.tick(80)
  const link = new URL(challengeUrl('https://example.org/', race, ''))
  const challenge = readChallenge(link.search)
  assert.equal(challenge.daily, course.daily)
  assert.deepEqual(draw(challenge.seed, challenge.filter), race.gates)
  for (const bad of [
    '?seed=20260230&daily=2026-02-30',
    '?seed=42&daily=2026-11-14',
    link.search + '&category=All+Mix',
    link.search + '&daily=2026-11-14',
  ]) {
    assert.equal(readChallenge(bad).daily, undefined)
  }
})

test('a lane change feels immediate, the road accelerates and boosts keep reading time constant', () => {
  const race = new Race(2, 'All Mix')
  race.lane = 1
  race.tick(1 / 60)
  assert.ok(race.steering > 0.25 && race.steering < 1)
  race.tick(6 / 60)
  assert.ok(race.steering >= 0.9)
  const early = race.velocity
  race.lane = race.gates[0].correct
  race.tick(approach - 7 / 60)
  assert.ok(early < race.velocity)
  const crossing = race.velocity
  race.tick(0.4)
  assert.ok(race.velocity > crossing)
  race.tick((segment - approach) / race.speed - 0.4)
  for (let i = 1; i < 8; i++) {
    const time = race.elapsed
    race.lane = race.gates[i].correct
    race.tick(approach)
    assert.equal(race.choices.length, i + 1)
    assert.ok(Math.abs(race.elapsed - time - approach) < 1e-8)
    race.tick((segment - approach) / race.speed)
  }
  assert.equal(race.points, 1300)
  assert.equal(race.multiplier, 2)
  assert.ok(race.elapsed > 52 && race.elapsed < 53)
})

test('near misses start at gate three and can only score once per gate', () => {
  const race = new Race(3, 'All Mix')
  for (let i = 0; i < 8; i++) gate(race, 'late')
  assert.equal(race.nearMisses, 6)
  assert.equal(race.points, 1600)
  assert.equal(race.lastPoints, 250)
  const link = new URL(challengeUrl('https://example.org/', race, ''))
  const replay = new Race(3, 'All Mix', readChallenge(link.search).moves)
  replay.tick(90)
  assert.equal(replay.points, race.points)
  assert.ok(Math.abs(replay.travel - race.travel) < 1e-8)
  const other = new Race(4, 'All Mix')
  gate(other, 'correct')
  gate(other, 'correct')
  other.lane = other.gates[2].correct
  other.tick(approach - 0.4)
  assert.ok(other.closeWindow)
  other.lane = 1 - other.lane
  other.tick(0.2)
  other.lane = 1 - other.lane
  other.tick(0.2)
  assert.equal(other.nearMiss, false)
  assert.equal(other.lastPoints, 140)
  other.tick((segment - approach) / other.speed)
  const before = other.elapsed
  gate(other, 'miss')
  assert.ok(Math.abs(other.elapsed - before - segment - penalty) < 1e-8)
  assert.equal(other.multiplier, 1)
  assert.equal(other.lastPoints, 0)
})

test('custom races keep eight questions, player credit and ghost scoring, bad data falls back to the bank', () => {
  const custom = packCustom([{ prompt: 'One plus two?', answers: ['4', '3'], correct: 1 }])
  const race = new Race(7, 'All Mix', undefined, { custom })
  for (let i = 0; i < 8; i++) gate(race, 'late')
  const url = new URL(challengeUrl('https://example.org/', race, 'Sam'))
  const c = readChallenge(url.search)
  const ghost = new Race(c.seed, c.filter, c.moves, c)
  ghost.tick(90)
  assert.equal(ghost.points, race.points)
  assert.equal(ghost.gates[0].source, playerLabel)
  assert.equal(ghost.gates[0].answers[ghost.gates[0].correct], '3')
  assert.deepEqual(ghost.gates.slice(1), draw(7, 'All Mix').slice(1))
  for (const bad of [
    url.search + 'x&custom=x',
    url.search.replace(custom, 'garbage'),
    url.search + '&daily=2026-01-01',
  ]) {
    const fallback = readChallenge(bad)
    assert.equal(fallback.moves, undefined)
    assert.equal(fallback.custom, undefined)
    assert.deepEqual(
      new Race(fallback.seed, fallback.filter, undefined, fallback).gates,
      draw(7, 'All Mix'),
    )
  }
})

test('personal best compares points then time, with separate daily and solo records', () => {
  const storage = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
  })
  try {
    const run = { filter: 'All Mix', points: 600, elapsed: 57 }
    assert.ok(firstDrive())
    assert.equal(firstDrive(), false)
    assert.ok(recordBest(run).improved)
    assert.equal(recordBest({ ...run, elapsed: 58 }).improved, false)
    assert.equal(recordBest({ ...run, elapsed: 55 }).improved, true)
    assert.ok(recordBest({ ...run, points: 200, daily: '2026-11-14' }).improved)
    assert.deepEqual(recordBest({ ...run, points: 100 }).best, { points: 600, time: 55 })
    assert.ok(storage.size >= 3)
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw Error('blocked')
      },
    })
    assert.ok(recordBest(run).improved)
    assert.equal(recordBest(run).improved, false)
    assert.ok(firstDrive())
    assert.equal(firstDrive(), false)
  } finally {
    delete globalThis.localStorage
  }
})
