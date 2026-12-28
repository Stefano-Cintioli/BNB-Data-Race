// Add the hashed Vite bundle and local artwork to the offline shell.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => entry.parentPath.slice(4) + '/' + entry.name)
  .sort()
const hash = createHash('sha256')
for (const path of files) hash.update(path).update(await readFile('dist' + path))
const worker = await readFile('scripts/worker.js', 'utf8')
await writeFile(
  'dist/sw.js',
  `const version = 'bnb-dash-${hash.digest('hex').slice(0, 16)}'\nconst files = ${JSON.stringify(files)}\n` +
    worker,
)
