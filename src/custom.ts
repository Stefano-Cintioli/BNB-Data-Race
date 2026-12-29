import { unzlibSync, zlibSync } from 'fflate'

export type CustomQuestion = { prompt: string; answers: [string, string]; correct: 0 | 1 }
export const playerLabel = 'Questions made by a player, not by BNB Chain'
export const customLimits = { count: 5, prompt: 64, answer: 18 } as const
const maxPayload = 1200
// Five rows with at most 100 UTF-16 units each, plus JSON syntax.
const maxBytes = 2048

// A "dot" alone can describe a marker or the token DOT. Look for a domain
// ending or an explicit path instead, allowing spoken and spaced-out letters.
const suffixes = (
  'com org net io co me ai app dev info biz xyz gg cc uk us eu ru de fr br cn jp ca ' +
  'site online tech cloud link click top vip pro live shop club finance money trade eth bnb crypto'
)
  .split(' ')
  .map((suffix) => suffix.split('').join(' *'))
  .join('|')
const spokenDomain = new RegExp(
  String.raw`[\p{L}\p{N}] d *o *t (?:${suffixes}|[a-z]{2,} (?:dot|slash))(?![\p{L}\p{N}])`,
  'iu',
)

function hasSpokenLink(text: string) {
  const words = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('0', 'o')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
  return spokenDomain.test(words)
}

function plain(value: string, limit: number, field: string) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit) {
    throw new Error(`${field} needs 1 to ${limit} characters.`)
  }
  const text = value.trim().normalize('NFC')
  const checked = text.normalize('NFKC')
  // Allow letters from other scripts. Exclude hidden formatting, markup,
  // handles, URI delimiters and domain names, including full-width variants.
  if (
    text.length > limit ||
    /[\p{C}\p{Default_Ignorable_Code_Point}\p{Zl}\p{Zp}]/u.test(value) ||
    !/^[\p{L}\p{N}\p{M} ?!¿¡؟،'’“”,.()%&$+\-]+$/u.test(checked) ||
    !/[\p{L}\p{N}]/u.test(checked) ||
    /\p{M}{3}|(?:^| )\p{M}/u.test(checked) ||
    /\.(?!$)/u.test(checked.replace(/(\d)\.(?=\d)/, '$1')) ||
    hasSpokenLink(checked)
  ) {
    throw new Error(`${field} must be plain text without links or handles.`)
  }
  return text
}

function validate(row: CustomQuestion, index: number): CustomQuestion {
  const field = `Question ${index + 1}`
  if (!Array.isArray(row?.answers) || row.answers.length !== 2 || ![0, 1].includes(row.correct)) {
    throw new Error(`${field} needs two choices and one correct answer.`)
  }
  const prompt = plain(row.prompt, customLimits.prompt, field)
  const first = plain(row.answers[0], customLimits.answer, `${field}, answer A`)
  const second = plain(row.answers[1], customLimits.answer, `${field}, answer B`)
  if (first.normalize('NFKC').toLowerCase() === second.normalize('NFKC').toLowerCase()) {
    throw new Error(`${field} needs two different answers.`)
  }
  return { prompt, answers: [first, second], correct: row.correct }
}

export function packCustom(items: CustomQuestion[]): string {
  if (!Array.isArray(items) || items.length < 1 || items.length > customLimits.count) {
    throw new Error(`Include 1 to ${customLimits.count} questions.`)
  }
  const json = JSON.stringify(Array.from(items, validate))
  const data = zlibSync(new TextEncoder().encode(json))
  const payload = btoa(String.fromCharCode(...data))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
  if (payload.length + 1 > maxPayload) {
    throw new Error('The link is too long. Shorten a question or remove one.')
  }
  return '1' + payload
}

export function unpackCustom(value: string): CustomQuestion[] | undefined {
  if (typeof value !== 'string' || value.length > maxPayload || !/^1[A-Za-z0-9_-]+$/.test(value)) return
  try {
    const raw = atob(value.slice(1).replaceAll('-', '+').replaceAll('_', '/'))
    const compressed = Uint8Array.from(raw, (c) => c.charCodeAt(0))
    const bytes = unzlibSync(compressed, { out: new Uint8Array(maxBytes + 1) })
    if (bytes.length > maxBytes) return
    const items = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    // Revalidate untrusted input and reject truncation, extra fields, damaged
    // checksums, trailing bytes and alternate encodings of the same challenge.
    if (packCustom(items) === value) return items
  } catch {
    return undefined
  }
}
