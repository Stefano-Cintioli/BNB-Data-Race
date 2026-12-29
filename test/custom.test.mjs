import assert from 'node:assert/strict'
import test from 'node:test'
import { zlibSync } from 'fflate'
import { packCustom, unpackCustom } from '../src/custom.ts'

const sample = { prompt: '¿Qué token se usa para gas?', answers: ['USDT', 'BNB'], correct: 1 }

// Simulate URLs built outside the editor, including malformed UTF-8 and JSON.
function encode(bytes) {
  return '1' + Buffer.from(zlibSync(bytes)).toString('base64url')
}

test('one to five custom questions round-trip through a compact URL', () => {
  const rows = [
    sample,
    { prompt: '哪一个是代币？', answers: ['代币', '游戏'], correct: 0 },
    { prompt: 'What does TVL measure?', answers: ['Trade fees', 'Value locked'], correct: 1 },
    { prompt: 'Which is higher?', answers: ['1.3', '1.2'], correct: 0 },
    { prompt: 'ما هو رمز الشبكة؟', answers: ['BNB', 'USDT'], correct: 0 },
  ]
  for (let count = 1; count <= rows.length; count++) {
    const items = rows.slice(0, count)
    const packed = packCustom(items)
    assert.match(packed, /^1[A-Za-z0-9_-]+$/)
    assert.ok(packed.length <= 1200)
    assert.deepEqual(unpackCustom(packed), items)
    assert.equal(packCustom(items), packed)
  }
})

test('invalid challenges cannot be created or imported by URL', () => {
  const invalid = [
    [],
    Array(6).fill(sample),
    [null],
    [{ ...sample, prompt: ' ' }],
    [{ ...sample, prompt: 'x'.repeat(65) }],
    [{ ...sample, answers: ['x'.repeat(19), 'ok'] }],
    [{ ...sample, answers: ['BNB', 'bnb '] }],
    [{ ...sample, answers: ['only'] }],
    [{ ...sample, answers: ['1', '2', '3'] }],
    [{ ...sample, answers: ['1', 2] }],
    [{ ...sample, correct: 2 }],
    [{ ...sample, correct: false }],
    [{ ...sample, correct: '1' }],
  ]
  for (const rows of invalid) {
    assert.throws(() => packCustom(rows))
    assert.equal(unpackCustom(encode(Buffer.from(JSON.stringify(rows)))), undefined)
  }
})

test('encoding rejects a challenge over budget even when every field fits', () => {
  let i = 0
  const letters = (size) =>
    Array.from({ length: size }, () => String.fromCharCode(0x4e00 + ((i++ * 41) % 20000))).join('')
  const items = Array.from({ length: 5 }, () => ({
    prompt: letters(64),
    answers: [letters(18), letters(18)],
    correct: 0,
  }))
  assert.throws(() => packCustom(items), /link is too long/)
})

test('plain text rules apply to every field and cover unsafe Unicode', () => {
  const unsafe = [
    'https://bnb.io',
    'BNB.io',
    'join me.io',
    'evil dot com',
    'x dot com slash',
    'X  DoT   COM',
    'x (dot) org',
    'evil(dot)net',
    'evil-d0t-c0m',
    'x d o t c o m',
    'ｘ ｄｏｔ ｃｏｍ',
    'bad dot co dot uk',
    'bad dot xyz',
    'x dot any slash',
    'bnb。org',
    '例子．测试',
    '127.0.0.1',
    'ＷＷＷ．ＢＮＢ．ｏｒｇ',
    '＠name',
    '@name',
    'name@bnb.io',
    '<b>hi</b>',
    'a\nb',
    'a\u200bb',
    'a\u202eb',
    'a\u2067b',
    'a\ud800b',
    'a\ufeffb',
  ]
  for (const value of unsafe) {
    for (const item of [
      { ...sample, prompt: value },
      { ...sample, answers: [value, 'BNB'] },
      { ...sample, answers: ['USDT', value] },
    ]) {
      assert.throws(() => packCustom([item]), undefined, value)
      assert.equal(unpackCustom(encode(Buffer.from(JSON.stringify([item])))), undefined)
    }
  }
})

test('ordinary references to dots and the token DOT stay playable', () => {
  const rows = [
    { prompt: 'Which dot is on the map?', answers: ['Red dot', 'Blue dot'], correct: 0 },
    { prompt: 'What is DOT in Web3?', answers: ['A token', 'A marker'], correct: 0 },
    { prompt: 'Which dot comes first?', answers: ['A dot in red', 'A dot in blue'], correct: 1 },
  ]
  assert.deepEqual(unpackCustom(packCustom(rows)), rows)
})

test('decoder rejects truncation, overlong payloads and noncanonical data', () => {
  const packed = packCustom([sample])
  for (let i = 0; i < packed.length; i++) {
    assert.equal(unpackCustom(packed.slice(0, i)), undefined)
  }
  const invalid = [
    null,
    '2' + packed.slice(1),
    '1' + 'a'.repeat(1200),
    packed + '=',
    packed + 'AAA',
    encode(Buffer.from('not json')),
    encode(Buffer.from([255, 254])),
    encode(Buffer.from(JSON.stringify([{ ...sample, extra: true }]))),
    encode(Buffer.from(JSON.stringify([sample]) + ' ')),
    encode(Buffer.alloc(400_000, 32)),
  ]
  for (const value of invalid) assert.equal(unpackCustom(value), undefined)
})
