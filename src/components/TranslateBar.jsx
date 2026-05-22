import { useEffect, useMemo, useState } from 'react'
import SpeakButton from './SpeakButton.jsx'
import SituationPicker from './SituationPicker.jsx'
import TagPicker from './TagPicker.jsx'
import { useDB } from '../hooks/useDB.js'
import { useSettings } from '../hooks/useSettings.js'
import { enrichUserInput } from '../lib/gemini.js'
import { saveWordWithProgress } from '../lib/userContent.js'

function emptyResult() {
  return null
}

export default function TranslateBar({ open, onClose, prefill = '', onOpenPhoto }) {
  const db = useDB()
  const { settings } = useSettings()
  const [input, setInput] = useState(prefill)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(emptyResult())
  const [type, setType] = useState('word')
  const [situationIds, setSituationIds] = useState(['general'])
  const [tags, setTags] = useState([])
  const [note, setNote] = useState('')
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(''), 1800)
    return () => clearTimeout(t)
  }, [toast])

  const primarySituationId = useMemo(() => situationIds[0] || 'general', [situationIds])

  async function onEnrich() {
    if (!input.trim()) return
    setLoading(true)
    setToast('')
    try {
      const data = await enrichUserInput(input.trim(), settings)
      setResult(data)
      setType(data.detectedType || 'word')
      setTags(Array.isArray(data.suggestedTags) ? data.suggestedTags : [])
    } catch (err) {
      console.error(err)
      setToast(err?.message || 'Enrich failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  async function onSave() {
    if (!result?.chinese) return
    const payload = {
      chinese: result.chinese,
      pinyin: result.pinyin,
      english: result.english,
      tags,
      note: note || '',
      source: 'translate',
      primarySituationId,
      situationIds,
      type: type === 'word' ? result.wordType || 'other' : 'phrase',
      hskEstimate: type === 'word' ? result.hskEstimate || null : null,
      example: type === 'word' ? result.example || null : null,
    }
    if (type === 'word') {
      await saveWordWithProgress(db, payload)
    } else {
      await db.saveUserPhrase(payload)
    }
    setToast('Saved to your library')
    setInput('')
    setResult(emptyResult())
    setNote('')
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] bg-black/35" onClick={onClose}>
      <div
        className="fixed bottom-0 left-0 right-0 mx-auto flex max-h-[96dvh] w-full max-w-lg flex-col rounded-t-2xl bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-border" />
        <div className="flex items-center justify-between px-4 py-2">
          <h2 className="font-semibold">Add</h2>
          <button type="button" onClick={onClose} className="text-xl text-ink-muted">×</button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-28">
          {onOpenPhoto ? (
            <button
              type="button"
              onClick={onOpenPhoto}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-muted py-3 text-sm font-semibold text-ink"
            >
              <span aria-hidden>📷</span>
              Add from photo instead
            </button>
          ) : null}
          <textarea
            className="min-h-28 w-full rounded-xl border border-border p-3 text-[15px] outline-none focus:border-coral"
            placeholder="Type or paste Chinese or English…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="button"
            onClick={onEnrich}
            disabled={loading || !input.trim()}
            className="w-full rounded-xl bg-coral py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? 'Enriching…' : 'Translate & Enrich'}
          </button>
          {result ? (
            <div className="space-y-3 rounded-xl border border-border p-3">
              <input className="w-full text-2xl font-bold outline-none" value={result.chinese || ''} onChange={(e) => setResult((r) => ({ ...r, chinese: e.target.value }))} />
              <input className="w-full text-coral outline-none" value={result.pinyin || ''} onChange={(e) => setResult((r) => ({ ...r, pinyin: e.target.value }))} />
              <input className="w-full text-sm text-ink-muted outline-none" value={result.english || ''} onChange={(e) => setResult((r) => ({ ...r, english: e.target.value }))} />
              <div className="flex items-center gap-2">
                <SpeakButton text={result.chinese || ''} label="Speak Chinese" />
                {type === 'word' && result.hskEstimate ? <span className="rounded-full bg-muted px-2 py-0.5 text-xs">HSK {result.hskEstimate}</span> : null}
                {type === 'word' && result.wordType ? <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{result.wordType}</span> : null}
              </div>
              {type === 'word' && result.example ? (
                <div className="rounded-lg bg-muted p-2 text-sm">
                  <input className="mb-1 w-full bg-transparent font-medium outline-none" value={result.example.chinese || ''} onChange={(e) => setResult((r) => ({ ...r, example: { ...r.example, chinese: e.target.value } }))} />
                  <input className="mb-1 w-full bg-transparent text-coral outline-none" value={result.example.pinyin || ''} onChange={(e) => setResult((r) => ({ ...r, example: { ...r.example, pinyin: e.target.value } }))} />
                  <input className="w-full bg-transparent text-ink-muted outline-none" value={result.example.english || ''} onChange={(e) => setResult((r) => ({ ...r, example: { ...r.example, english: e.target.value } }))} />
                </div>
              ) : null}
              <div className="flex gap-2">
                {['word', 'phrase'].map((opt) => (
                  <button key={opt} type="button" onClick={() => setType(opt)} className={`rounded-full border px-3 py-1 text-xs ${type === opt ? 'border-coral text-coral' : 'border-border text-ink-muted'}`}>{opt[0].toUpperCase() + opt.slice(1)}</button>
                ))}
              </div>
              <SituationPicker multiple value={situationIds} onChange={setSituationIds} />
              <TagPicker value={tags} onChange={setTags} />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note (optional)"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-coral"
              />
              <button type="button" onClick={onSave} className="w-full rounded-xl bg-coral py-2.5 font-semibold text-white">Save</button>
            </div>
          ) : null}
        </div>
        {toast ? <div className="toast-snackbar absolute bottom-20 left-1/2 -translate-x-1/2">{toast}</div> : null}
      </div>
    </div>
  )
}

