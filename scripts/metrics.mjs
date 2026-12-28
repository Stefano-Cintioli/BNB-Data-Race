import { rename, unlink, writeFile } from 'node:fs/promises'

// Optional build-time refresh. The game never has to contact DeFiLlama.
const snapshot = new URL('../src/data/metrics.json', import.meta.url)

function isBsc(name) {
  return ['bsc', 'bnb smart chain', 'binance smart chain'].includes(name?.toLowerCase())
}

function positive(value, metric) {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`Missing or invalid BSC ${metric}`)
  return value
}

async function refresh(request) {
  // One deadline covers all three responses, including their bodies. Do not
  // retry rate limits or leave sibling requests running after a failure.
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(new Error('DeFiLlama timed out')), 3000)
  async function get(url) {
    const response = await request(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`)
    return response.json()
  }

  try {
    return await Promise.all([
      get('https://api.llama.fi/v2/chains'),
      get(
        'https://api.llama.fi/overview/dexs/BSC?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true&dataType=dailyVolume',
      ),
      get('https://stablecoins.llama.fi/stablecoinchains'),
    ])
  } finally {
    clearTimeout(timeout)
    controller.abort()
  }
}

function validate([chains, dex, supplies]) {
  const bsc = chains.find((chain) => chain.chainId === 56 || isBsc(chain.name))
  if (!isBsc(dex.chain)) throw new Error('Expected BSC-specific DEX volume')
  // DeFiLlama already converts each peg (USD, EUR, etc.) to USD.
  const pegs = supplies.find((chain) => isBsc(chain.name))?.totalCirculatingUSD
  positive(pegs?.peggedUSD, 'USD-pegged supply')
  const amounts = Object.values(pegs)
  if (amounts.some((amount) => !Number.isFinite(amount) || amount < 0)) {
    throw new Error('Invalid BSC stablecoin supply')
  }

  return {
    updatedAt: new Date().toISOString(),
    tvl: positive(bsc?.tvl, 'TVL'),
    dexVolume24h: positive(dex.total24h, '24-hour DEX volume'),
    stablecoins: positive(
      amounts.reduce((a, b) => a + b, 0),
      'stablecoin supply',
    ),
  }
}

export async function updateMetrics(destination = snapshot, request = fetch) {
  const pending = new URL(`metrics.${process.pid}.tmp`, destination)
  try {
    const data = validate(await refresh(request))
    await writeFile(pending, JSON.stringify(data, null, 2) + '\n')
    await rename(pending, destination)
    return { updatedAt: data.updatedAt }
  } catch (error) {
    await unlink(pending).catch(() => {})
    return { error: error.message }
  }
}

if (import.meta.main) {
  const result = await updateMetrics()
  if (result.updatedAt) console.log('Updated BSC metrics from DeFiLlama at', result.updatedAt)
  else console.warn('Keeping bundled BSC data.', result.error)
}
