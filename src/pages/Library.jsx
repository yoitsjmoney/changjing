import { useEffect, useMemo, useState } from 'react'
import { useDB } from '../hooks/useDB.js'
import SituationPicker from '../components/SituationPicker.jsx'
import TagPicker from '../components/TagPicker.jsx'

function RowEditor({ open, onClose, value, onSave, isWord }) {
  const [draft, setDraft] = useState(value)
  if (!open || !draft) return null
  return (
    <div className="fixed inset-0 z-50 bg-black/30" onClick={onClose}>
      <div className="modal-sheet max-h-[90dvh]" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-semibold">Edit</h3>
        {['chinese', 'pinyin', 'english'].map((f) => (
          <input key={f} className="mt-2 w-full input-field" value={draft?.[f] || ''} onChange={(e) => setDraft((d) => ({ ...d, [f]: e.target.value }))} />
        ))}
        <SituationPicker multiple value={draft.situationIds || []} onChange={(v) => setDraft((d) => ({ ...d, situationIds: v, primarySituationId: v[0] || 'general' }))} />
        <TagPicker value={draft.tags || []} onChange={(v) => setDraft((d) => ({ ...d, tags: v }))} />
        {isWord ? <input className="mt-2 w-full input-field" value={draft.wordType || ''} placeholder="Type" onChange={(e) => setDraft((d) => ({ ...d, wordType: e.target.value }))} /> : null}
        <input className="mt-2 w-full input-field" value={draft.note || ''} placeholder="Note" onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} />
        <button type="button" className="mt-3 w-full rounded bg-coral py-2 font-semibold text-white" onClick={() => onSave(draft)}>Save</button>
      </div>
    </div>
  )
}

export default function Library() {
  const db = useDB()
  const [words, setWords] = useState([])
  const [phrases, setPhrases] = useState([])
  const [situations, setSituations] = useState([])
  const [query, setQuery] = useState('')
  const [editItem, setEditItem] = useState(null)
  const [editType, setEditType] = useState('word')

  useEffect(() => {
    let active = true
    async function load() {
      const [w, p, s] = await Promise.all([db.getUserWords(), db.getUserPhrases(), db.getUserSituations()])
      if (!active) return
      setWords(w)
      setPhrases(p)
      setSituations(s)
    }
    load()
    return () => { active = false }
  }, [db])

  const duplicateChinese = useMemo(() => {
    const counts = new Map()
    for (const w of words) counts.set(w.chinese, (counts.get(w.chinese) || 0) + 1)
    return counts
  }, [words])

  const filteredWords = words.filter((w) => `${w.chinese} ${w.pinyin} ${w.english}`.toLowerCase().includes(query.toLowerCase()))
  const filteredPhrases = phrases.filter((p) => `${p.chinese} ${p.pinyin} ${p.english}`.toLowerCase().includes(query.toLowerCase()))

  async function saveEdit(row) {
    if (editType === 'word') {
      await db.updateUserWord(row.id, row)
      setWords((prev) => prev.map((w) => (w.id === row.id ? { ...w, ...row } : w)))
    } else {
      await db.updateUserPhrase(row.id, row)
      setPhrases((prev) => prev.map((p) => (p.id === row.id ? { ...p, ...row } : p)))
    }
    setEditItem(null)
  }

  return (
    <div className="space-y-6">
      <input className="w-full rounded-xl border border-border px-3 py-2" placeholder="Search my library…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <section>
        <h3 className="text-sm font-semibold text-ink-muted">My Words</h3>
        <div className="mt-2 space-y-2">
          {filteredWords.map((w) => (
            <div key={w.id} className="rounded-xl border border-border bg-surface p-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">{w.chinese}</p>
                  <p className="text-sm text-coral">{w.pinyin}</p>
                  <p className="text-sm text-ink-muted">{w.english}</p>
                </div>
                <div className="flex gap-1">
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px]">{w.source || 'manual'}</span>
                  {duplicateChinese.get(w.chinese) > 1 ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-700">Duplicate</span> : null}
                </div>
              </div>
              <div className="mt-2 flex gap-2 text-xs">
                <button type="button" className="rounded border border-border px-2 py-1" onClick={() => { setEditType('word'); setEditItem(w) }}>✎ Edit</button>
                <button type="button" className="rounded border border-red-200 px-2 py-1 text-red-600" onClick={async () => { if (window.confirm('Delete this word?')) { if (w.photoId) await db.deletePhoto(w.photoId); await db.deleteUserWord(w.id); setWords((prev) => prev.filter((x) => x.id !== w.id)) } }}>🗑 Delete</button>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3 className="text-sm font-semibold text-ink-muted">My Phrases</h3>
        <div className="mt-2 space-y-2">
          {filteredPhrases.map((p) => (
            <div key={p.id} className="rounded-xl border border-border bg-surface p-3">
              <p className="font-semibold">{p.chinese}</p>
              <p className="text-sm text-coral">{p.pinyin}</p>
              <p className="text-sm text-ink-muted">{p.english}</p>
              <div className="mt-2 flex gap-2 text-xs">
                <button type="button" className="rounded border border-border px-2 py-1" onClick={() => { setEditType('phrase'); setEditItem(p) }}>✎ Edit</button>
                <button type="button" className="rounded border border-red-200 px-2 py-1 text-red-600" onClick={async () => { if (window.confirm('Delete this phrase?')) { await db.deleteUserPhrase(p.id); setPhrases((prev) => prev.filter((x) => x.id !== p.id)) } }}>🗑 Delete</button>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3 className="text-sm font-semibold text-ink-muted">My Situations</h3>
        <div className="mt-2 space-y-2">
          {situations.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl border border-border bg-surface p-3">
              <div>
                <p>{s.emoji} {s.chinese} <span className="text-sm text-ink-muted">({s.label})</span></p>
              </div>
              <button type="button" className="rounded border border-red-200 px-2 py-1 text-xs text-red-600" onClick={async () => { if (window.confirm('Delete this situation? Your saved words and phrases in this situation will not be deleted.')) { await db.deleteUserSituation(s.id); setSituations((prev) => prev.filter((x) => x.id !== s.id)) } }}>Delete</button>
            </div>
          ))}
        </div>
      </section>
      <RowEditor
        key={editItem ? `${editItem.id}-${editType}` : 'closed'}
        open={Boolean(editItem)}
        onClose={() => setEditItem(null)}
        value={editItem}
        onSave={saveEdit}
        isWord={editType === 'word'}
      />
    </div>
  )
}

