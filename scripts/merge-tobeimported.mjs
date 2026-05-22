/**
 * Merges vocab/phrases from src/data/tobeimported into src/data/vocab and src/data/phrases.
 * Existing entries win on duplicate id. Imports applied in library-session-N order.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const tobe = path.join(root, 'src/data/tobeimported')
const vocabOut = path.join(root, 'src/data/vocab')
const phrasesOut = path.join(root, 'src/data/phrases')
const situationsSrc = path.join(
  tobe,
  'library-session-1/src/data/situations.json',
)
const situationsDest = path.join(root, 'src/data/situations.json')

async function exists(p) {
  try {
    await fs.access(p)
    return true
  } catch {
    return false
  }
}

async function readJson(p) {
  const raw = await fs.readFile(p, 'utf8')
  return JSON.parse(raw)
}

async function writeJson(p, data) {
  await fs.writeFile(p, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

/** Existing / earlier lists win on duplicate `id`. */
function mergeById(baseList, additions) {
  const map = new Map()
  const order = []
  for (const item of baseList) {
    if (!item?.id || map.has(item.id)) continue
    map.set(item.id, item)
    order.push(item.id)
  }
  for (const item of additions) {
    if (!item?.id || map.has(item.id)) continue
    map.set(item.id, item)
    order.push(item.id)
  }
  return order.map((id) => map.get(id))
}

async function listSessionDirs() {
  const names = await fs.readdir(tobe)
  return names
    .filter((n) => n.startsWith('library-session-'))
    .sort((a, b) => {
      const na = parseInt(a.replace(/\D/g, ''), 10) || 0
      const nb = parseInt(b.replace(/\D/g, ''), 10) || 0
      return na - nb
    })
}

async function collectImportFiles(subdir) {
  const sessions = await listSessionDirs()
  const files = []
  for (const session of sessions) {
    const dir = path.join(tobe, session, 'src/data', subdir)
    if (!(await exists(dir))) continue
    const entries = await fs.readdir(dir)
    for (const name of entries) {
      if (!name.endsWith('.json')) continue
      files.push({
        session,
        situationId: name.replace(/\.json$/, ''),
        full: path.join(dir, name),
      })
    }
  }
  return files
}

async function mergeKind(subdir, outDir) {
  const imports = await collectImportFiles(subdir)
  const bySituation = new Map()
  for (const f of imports) {
    if (!bySituation.has(f.situationId)) bySituation.set(f.situationId, [])
    bySituation.get(f.situationId).push(f)
  }

  const situationIds = new Set([
    ...(await fs.readdir(outDir).catch(() => []))
      .filter((n) => n.endsWith('.json'))
      .map((n) => n.replace(/\.json$/, '')),
    ...bySituation.keys(),
  ])

  for (const id of situationIds) {
    const outPath = path.join(outDir, `${id}.json`)
    let base = []
    if (await exists(outPath)) {
      base = await readJson(outPath)
      if (!Array.isArray(base)) base = []
    }

    const chunks = bySituation.get(id) ?? []
    chunks.sort((a, b) => {
      const na = parseInt(a.session.replace(/\D/g, ''), 10) || 0
      const nb = parseInt(b.session.replace(/\D/g, ''), 10) || 0
      return na - nb
    })

    let merged = [...base]
    for (const ch of chunks) {
      const add = await readJson(ch.full)
      if (!Array.isArray(add)) continue
      merged = mergeById(merged, add)
    }

    if (merged.length > 0 || (await exists(outPath))) {
      await writeJson(outPath, merged)
    }
  }
}

async function copySituations() {
  if (await exists(situationsSrc)) {
    await fs.copyFile(situationsSrc, situationsDest)
  }
}

async function main() {
  await copySituations()
  await mergeKind('vocab', vocabOut)
  await mergeKind('phrases', phrasesOut)
  console.log('Merged tobeimported into src/data (vocab, phrases, situations.json).')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
