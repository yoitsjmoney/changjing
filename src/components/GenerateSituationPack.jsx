import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { generateSituationPack } from '../lib/gemini.js'
import { saveSituationPack } from '../lib/userContent.js'
import { useDB } from '../hooks/useDB.js'
import { useSettings } from '../hooks/useSettings.js'

export default function GenerateSituationPack({ open, onClose, folders = [] }) {
  const db = useDB()
  const navigate = useNavigate()
  const { settings } = useSettings()
  const [topic, setTopic] = useState('')
  const [folderId, setFolderId] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [pack, setPack] = useState(null)

  function reset() {
    setTopic('')
    setFolderId('')
    setLoading(false)
    setSaving(false)
    setError('')
    setPack(null)
  }

  function handleClose() {
    reset()
    onClose?.()
  }

  async function onGenerate() {
    const trimmed = topic.trim()
    if (!trimmed) return
    setLoading(true)
    setError('')
    setPack(null)
    try {
      const result = await generateSituationPack({
        topic: trimmed,
        hskLevel: settings.hskLevel,
        wordCount: 12,
        phraseCount: 8,
        settings,
      })
      setPack(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generation failed.')
    } finally {
      setLoading(false)
    }
  }

  async function onSave() {
    if (!pack) return
    setSaving(true)
    setError('')
    try {
      const situationId = await saveSituationPack(db, pack, { folderId: folderId || null })
      handleClose()
      navigate(`/s/${situationId}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save pack.')
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <div className="modal-backdrop z-[60]" onClick={handleClose}>
      <div
        className="modal-sheet max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-ink">Generate situation pack</h2>
        <p className="mt-1 text-sm text-ink-muted">
          AI creates a new situation with vocab and phrases. Uses your HSK setting from Settings.
        </p>

        {!pack ? (
          <>
            <input
              className="input-field mt-4"
              placeholder="e.g. At the dentist, Buying train tickets…"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !loading) onGenerate()
              }}
            />
            {folders.length > 0 ? (
              <select
                className="input-field mt-2"
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
              >
                <option value="">No folder</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.emoji} {f.name}
                  </option>
                ))}
              </select>
            ) : null}
            {error ? (
              <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
            ) : null}
            <button
              type="button"
              disabled={loading || !topic.trim()}
              onClick={onGenerate}
              className="btn-primary mt-4 w-full disabled:opacity-50"
            >
              {loading ? 'Generating…' : 'Generate pack'}
            </button>
          </>
        ) : (
          <>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-muted/50 p-3">
              <span className="text-3xl" aria-hidden>
                {pack.situation.emoji}
              </span>
              <div>
                <p className="font-chinese text-lg font-semibold text-ink">
                  {pack.situation.chinese}
                </p>
                <p className="pinyin-text text-sm">{pack.situation.pinyin}</p>
                <p className="text-sm text-ink-muted">{pack.situation.label}</p>
              </div>
            </div>

            <p className="section-label mt-4">
              {pack.vocab.length} words · {pack.phrases.length} phrases
            </p>
            <ul className="max-h-40 space-y-1.5 overflow-y-auto">
              {pack.vocab.map((w) => (
                <li key={w._key} className="pack-preview-item">
                  <span className="font-chinese font-medium text-ink">{w.chinese}</span>
                  <span className="text-ink-muted"> — {w.english}</span>
                </li>
              ))}
            </ul>
            <ul className="mt-2 max-h-32 space-y-1.5 overflow-y-auto">
              {pack.phrases.map((p) => (
                <li key={p._key} className="pack-preview-item text-xs">
                  <span className="font-chinese text-ink">{p.chinese}</span>
                </li>
              ))}
            </ul>

            {error ? (
              <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
            ) : null}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className="btn-secondary flex-1"
                disabled={saving}
                onClick={() => {
                  setPack(null)
                  setError('')
                }}
              >
                Regenerate
              </button>
              <button
                type="button"
                className="btn-primary flex-1 disabled:opacity-50"
                disabled={saving}
                onClick={onSave}
              >
                {saving ? 'Saving…' : 'Save & open'}
              </button>
            </div>
          </>
        )}

        <button type="button" className="btn-ghost mt-3 w-full" onClick={handleClose}>
          Cancel
        </button>
      </div>
    </div>
  )
}
