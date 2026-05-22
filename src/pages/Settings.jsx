import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'
import { useDB } from '../hooks/useDB.js'
import { useSettings } from '../hooks/useSettings.js'
import { exportData, importData } from '../lib/exportImport.js'
import { ACCENT_OPTIONS } from '../lib/accents.js'

const personalities = [
  'Friendly tutor',
  'Strict teacher',
  'Casual friend',
  'Patient grandparent',
]

const corrections = ['Always', 'Gently', 'Big mistakes only', 'Never']

const focuses = ['Free chat', 'Vocab drill', 'Grammar focus', 'Role-play']

const ratios = [
  'Full immersion',
  'Help on request',
  'Balanced',
  'Beginner',
]

const lengths = ['Short', 'Medium', 'Detailed']

export default function Settings() {
  const { settings, updateSettings, resetSettings } = useSettings()
  const db = useDB()
  const fileInputRef = useRef(null)
  const [apiKeyDraft, setApiKeyDraft] = useState('')
  const hasSavedKey = Boolean(settings.geminiApiKey?.trim())
  const hasBuildKey = Boolean(import.meta.env.VITE_GEMINI_API_KEY?.trim())

  const handleExport = () => {
    exportData(db)
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    await importData(db, file)
    event.target.value = ''
  }

  return (
    <div className="page-shell-narrow">
      <header className="page-header-static">
        <Link to="/" className="link-back">
          ← Home
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-ink">Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Preferences are saved on this device only.
        </p>
      </header>

      <main className="space-y-6 px-4 py-6">
        <section className="card p-4">
          <h2 className="text-sm font-semibold text-ink">Appearance</h2>
          <p className="mt-1 text-xs text-ink-muted">Theme applies across the app.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              { id: 'light', label: 'Light' },
              { id: 'dark', label: 'Dark' },
              { id: 'system', label: 'System' },
            ].map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => updateSettings({ themeMode: id })}
                className={`chip ${(settings.themeMode ?? 'system') === id ? 'chip-active' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-4 text-xs font-medium text-subtle">Accent color</p>
          <div className="mt-2 flex gap-4">
            {ACCENT_OPTIONS.map(({ id, label, swatch }) => {
              const active = (settings.accentColor ?? 'coral') === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateSettings({ accentColor: id })}
                  className="flex flex-col items-center gap-1.5"
                  aria-pressed={active}
                >
                  <span
                    className={`accent-swatch ${active ? 'accent-swatch-active' : 'ring-transparent'}`}
                    style={{ backgroundColor: swatch }}
                    aria-hidden
                  />
                  <span className={`text-xs font-medium ${active ? 'text-coral' : 'text-ink-muted'}`}>
                    {label}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="card p-4">
          <h2 className="text-sm font-semibold text-ink">Gemini API key</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Powers chat, translate, photo labels, and AI packs. Get a free key at{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-coral underline"
            >
              Google AI Studio
            </a>
            . Stored only on this device.
          </p>
          {hasBuildKey && (
            <p className="mt-2 text-xs text-ink-muted">
              A key is also set for this build (e.g. from Netlify or .env). Your saved key below is used if the build has none.
            </p>
          )}
          {hasSavedKey && !apiKeyDraft && (
            <p className="mt-2 text-xs font-medium text-ink">Key saved on this device.</p>
          )}
          <label className="mt-3 block text-xs font-medium text-subtle" htmlFor="gemini-api-key">
            API key
          </label>
          <input
            id="gemini-api-key"
            type="password"
            autoComplete="off"
            placeholder={hasSavedKey ? 'Paste a new key to replace' : 'AIza…'}
            value={apiKeyDraft}
            onChange={(e) => setApiKeyDraft(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              disabled={!apiKeyDraft.trim()}
              onClick={() => {
                updateSettings({ geminiApiKey: apiKeyDraft.trim() })
                setApiKeyDraft('')
              }}
            >
              Save key
            </button>
            {hasSavedKey && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  updateSettings({ geminiApiKey: '' })
                  setApiKeyDraft('')
                }}
              >
                Remove saved key
              </button>
            )}
          </div>
        </section>

        <section className="card p-4">
          <h2 className="text-sm font-semibold text-ink">
            HSK level <span className="font-normal text-subtle">[No limit]</span>
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Guides the tutor’s difficulty; does not filter lists here.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => updateSettings({ hskLevel: null })}
              className={`chip ${settings.hskLevel == null ? 'chip-active' : ''}`}
            >
              No limit
            </button>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updateSettings({ hskLevel: n })}
                className={`chip ${settings.hskLevel === n ? 'chip-active' : ''}`}
              >
                HSK{n}
              </button>
            ))}
          </div>
        </section>

        <SettingSegmented
          title="Personality"
          hint="[Friendly tutor]"
          options={personalities}
          value={settings.personality}
          onChange={(personality) => updateSettings({ personality })}
        />

        <SettingSegmented
          title="Correction mode"
          hint="[Gently]"
          options={corrections}
          value={settings.correctionMode}
          onChange={(correctionMode) => updateSettings({ correctionMode })}
        />

        <SettingSegmented
          title="Conversation focus"
          hint="[Free chat]"
          options={focuses}
          value={settings.conversationFocus}
          onChange={(conversationFocus) => updateSettings({ conversationFocus })}
        />

        <SettingSegmented
          title="English ratio"
          hint="[Help on request]"
          options={ratios}
          value={settings.englishRatio}
          onChange={(englishRatio) => updateSettings({ englishRatio })}
        />

        <SettingSegmented
          title="Response length"
          hint="[Short]"
          options={lengths}
          value={settings.responseLength}
          onChange={(responseLength) => updateSettings({ responseLength })}
        />

        <button
          type="button"
          onClick={resetSettings}
          className="btn-secondary w-full"
        >
          Reset to defaults
        </button>

        <section className="card p-4">
          <h2 className="text-sm font-semibold text-ink">Data</h2>
          <div className="mt-3 flex flex-col gap-2">
            <button type="button" onClick={handleExport} className="setting-option-inactive">
              Export backup
            </button>
            <button type="button" onClick={handleImportClick} className="setting-option-inactive">
              Import backup
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
        </section>
      </main>

      <BottomNav />
    </div>
  )
}

function SettingSegmented({ title, hint, options, value, onChange }) {
  return (
    <section className="card p-4">
      <h2 className="text-sm font-semibold text-ink">
        {title} <span className="font-normal text-subtle">{hint}</span>
      </h2>
      <div className="mt-3 flex flex-col gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={value === opt ? 'setting-option-active' : 'setting-option-inactive'}
          >
            {opt}
          </button>
        ))}
      </div>
    </section>
  )
}
