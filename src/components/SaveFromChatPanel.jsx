import { useEffect, useState } from 'react'
import { useDB } from '../hooks/useDB.js'
import SituationPicker from './SituationPicker.jsx'
import { saveWordWithProgress } from '../lib/userContent.js'

export default function SaveFromChatPanel({ parsed, defaultSituationId, onDone }) {
  const db = useDB()
  const [type, setType] = useState('phrase')
  const [situationIds, setSituationIds] = useState(defaultSituationId ? [defaultSituationId] : ['general'])
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(''), 1800)
    return () => clearTimeout(t)
  }, [toast])

  async function onSave() {
    const primarySituationId = situationIds[0] || 'general'
    const payload = {
      chinese: parsed.chinese,
      pinyin: parsed.pinyin,
      english: parsed.english,
      source: 'chat',
      primarySituationId,
      situationIds,
      tags: [],
      note: '',
    }
    if (type === 'word') {
      await saveWordWithProgress(db, payload)
    } else {
      await db.saveUserPhrase(payload)
    }
    setToast('Saved to your library')
    window.setTimeout(() => onDone?.(), 1400)
  }

  return (
    <div className="relative mt-2 rounded-lg border border-border bg-muted p-2">
      <p className="text-sm font-medium">{parsed.chinese}</p>
      <p className="text-xs text-ink-muted">{parsed.english}</p>
      <div className="mt-2 flex gap-2">
        {['word', 'phrase'].map((opt) => (
          <button key={opt} type="button" onClick={() => setType(opt)} className={`rounded-full border px-2 py-0.5 text-xs ${type === opt ? 'border-coral text-coral' : 'border-border text-ink-muted'}`}>{opt}</button>
        ))}
      </div>
      <SituationPicker multiple value={situationIds} onChange={setSituationIds} />
      <button type="button" onClick={onSave} className="mt-2 rounded-lg bg-coral px-3 py-1.5 text-xs font-semibold text-white">
        Save
      </button>
      {toast ? (
        <div className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap toast-snackbar text-[11px]">
          {toast}
        </div>
      ) : null}
    </div>
  )
}

