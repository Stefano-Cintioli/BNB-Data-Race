import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { updateMetrics } from '../scripts/metrics.mjs'

async function snapshot(t) {
  const dir = await mkdtemp(join(tmpdir(), 'dash-metrics-'))
  t.after(() => rm(dir, { recursive: true }))
  const file = pathToFileURL(join(dir, 'metrics.json'))
  await writeFile(file, 'null')
  return file
}

// Synthetic amounts only. Never contact the network or write production data.
function fixture(url) {
  switch (new URL(url).pathname) {
    case '/v2/chains':
      return Response.json([{ chainId: 56, name: 'BSC', tvl: 100 }])
    case '/overview/dexs/BSC':
      return Response.json({ chain: 'BSC', total24h: 50 })
    case '/stablecoinchains':
      return Response.json([{ name: 'BSC', totalCirculatingUSD: { peggedUSD: 20, peggedEUR: 7 } }])
    default:
      throw new Error('Unexpected URL')
  }
}

test('complete BSC snapshot includes all peg groups in USD', async (t) => {
  const file = await snapshot(t)
  await updateMetrics(file, fixture)
  const { updatedAt, ...values } = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(new Date(updatedAt).toISOString(), updatedAt)
  assert.deepEqual(values, { tvl: 100, dexVolume24h: 50, stablecoins: 27 })
})

test('duplicate chain IDs require an exact BSC name and never fall back to an alias', async (t) => {
  const file = await snapshot(t)
  const chains = [
    { chainId: 56, name: 'Another Chain', tvl: 1 },
    { chainId: 56, name: 'BNB Smart Chain', tvl: 2 },
    { chainId: 56, name: 'BSC', tvl: 100 },
  ]
  const request = (url) => (url.endsWith('/v2/chains') ? Response.json(chains) : fixture(url))
  await updateMetrics(file, request)
  const saved = await readFile(file, 'utf8')
  assert.equal(JSON.parse(saved).tvl, 100)
  chains.pop()
  assert.match((await updateMetrics(file, request)).error, /invalid BSC TVL/)
  assert.equal(await readFile(file, 'utf8'), saved)
})

test('malformed, partial and non-BSC snapshots preserve the last good data', async (t) => {
  const file = await snapshot(t)
  await updateMetrics(file, fixture)
  const saved = await readFile(file, 'utf8')
  for (const badDex of [
    new Response('bad json'),
    Response.json({ chain: 'BSC' }),
    Response.json({ chain: 'BSC', total24h: -1 }),
    Response.json({ chain: 'Ethereum', total24h: 50 }),
  ]) {
    await updateMetrics(file, (url) => (url.includes('/dexs/') ? badDex : fixture(url)))
    assert.equal(await readFile(file, 'utf8'), saved)
  }
})

function neverRespond(signal) {
  return new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
}

test('HTTP 429 cancels in-flight requests without retries and keeps the static fallback', async (t) => {
  const file = await snapshot(t)
  const signals = []
  const result = await updateMetrics(file, (url, { signal }) => {
    signals.push(signal)
    if (url.includes('/dexs/')) return new Response(null, { status: 429 })
    return neverRespond(signal)
  })
  assert.match(result.error, /HTTP 429/)
  assert.equal(signals.length, 3)
  assert.ok(signals.every((signal) => signal.aborted))
  assert.equal(await readFile(file, 'utf8'), 'null')
})

test('unresponsive requests abort within 3.5 seconds and keep the static fallback', async (t) => {
  const file = await snapshot(t)
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const signals = []
  const attempt = updateMetrics(file, (_, { signal }) => {
    signals.push(signal)
    return neverRespond(signal)
  })
  t.mock.timers.tick(3500)
  assert.equal(signals.length, 3)
  assert.ok(signals.every((signal) => signal.aborted))
  assert.match((await attempt).error, /timed out/)
  assert.equal(await readFile(file, 'utf8'), 'null')
})
