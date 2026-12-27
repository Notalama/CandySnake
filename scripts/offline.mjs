import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => (f.parentPath + '/' + f.name).replaceAll('\\', '/').replace(/^dist\//, './'))
  .sort()
const hash = createHash('sha256')
const worker = await readFile('scripts/worker.js', 'utf8')
for (const file of files) hash.update(file).update(await readFile('dist/' + file))
const version = hash.update(worker).digest('hex').slice(0, 16)
await writeFile('dist/sw.js', `const version="${version}", files=${JSON.stringify(files)};\n` + worker)
