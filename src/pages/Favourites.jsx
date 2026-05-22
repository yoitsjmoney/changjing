import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'
import VocabCard from '../components/VocabCard.jsx'
import PhraseRow from '../components/PhraseRow.jsx'
import {
  getSituation,
  phrasesBySituation,
  vocabBySituation,
} from '../lib/content.js'
import { useFavourites } from '../hooks/useFavourites.js'
import { useSettings } from '../hooks/useSettings.js'
import { useDB } from '../hooks/useDB.js'
import { useEffect } from 'react'
import Library from './Library.jsx'

export default function Favourites() {
  const [tab, setTab] = useState('words')
  const db = useDB()
  const [userWords, setUserWords] = useState([])
  const [userPhrases, setUserPhrases] = useState([])
  const {
    favourites,
    isVocabFavourite,
    isPhraseFavourite,
    toggleVocab,
    togglePhrase,
  } = useFavourites()
  const { settings } = useSettings()

  const starredWords = useMemo(() => {
    const out = []
    for (const ref of favourites.vocab) {
      const sit = getSituation(ref.situationId)
      const list = vocabBySituation[ref.situationId]
      const item = list?.find((v) => v.id === ref.itemId)
      if (sit && item) out.push({ situation: sit, item })
    }
    return [...out, ...userWords.map((item) => ({ situation: { id: item.primarySituationId || 'general' }, item: { ...item, mine: true } }))]
  }, [favourites.vocab, userWords])

  const starredPhrases = useMemo(() => {
    const out = []
    for (const ref of favourites.phrases) {
      const sit = getSituation(ref.situationId)
      const list = phrasesBySituation[ref.situationId]
      const phrase = list?.find((p) => p.id === ref.itemId)
      if (sit && phrase) out.push({ situation: sit, phrase })
    }
    return [...out, ...userPhrases.map((phrase) => ({ situation: { id: phrase.primarySituationId || 'general' }, phrase: { ...phrase, mine: true } }))]
  }, [favourites.phrases, userPhrases])

  useEffect(() => {
    let active = true
    async function load() {
      const [w, p] = await Promise.all([db.getUserWords(), db.getUserPhrases()])
      if (!active) return
      setUserWords(w)
      setUserPhrases(p)
    }
    load()
    return () => { active = false }
  }, [db])

  return (
    <div className="page-shell-narrow">
      <header className="page-header-static">
        <Link to="/" className="link-back">
          ← Home
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-ink">Favourites</h1>
      </header>

      <div className="px-4 pt-4">
        <div className="tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'words'}
            className={`tab-bar-btn ${tab === 'words' ? 'tab-bar-btn-active' : 'tab-bar-btn-inactive'}`}
            onClick={() => setTab('words')}
          >
            Words
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'phrases'}
            className={`tab-bar-btn ${tab === 'phrases' ? 'tab-bar-btn-active' : 'tab-bar-btn-inactive'}`}
            onClick={() => setTab('phrases')}
          >
            Phrases
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'library'}
            className={`tab-bar-btn ${tab === 'library' ? 'tab-bar-btn-active' : 'tab-bar-btn-inactive'}`}
            onClick={() => setTab('library')}
          >
            My Library
          </button>
        </div>
      </div>

      <main className="px-4 py-4">
        {tab === 'library' ? (
          <Library />
        ) : tab === 'words' ? (
          starredWords.length === 0 ? (
            <Empty
              title="No starred words yet"
              body="Tap the star on any vocabulary card to save it here."
            />
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {starredWords.map(({ situation, item }) => (
                <VocabCard
                  key={`${situation.id}-${item.id}`}
                  item={item}
                  starred={isVocabFavourite(situation.id, item.id)}
                  onToggleStar={() => toggleVocab(situation.id, item.id)}
                  showImageSection={settings.showVocabImages}
                />
              ))}
            </div>
          )
        ) : starredPhrases.length === 0 ? (
          <Empty
            title="No starred phrases yet"
            body="Star phrases from any situation to review them here."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {starredPhrases.map(({ situation, phrase }) => (
              <PhraseRow
                key={`${situation.id}-${phrase.id}`}
                phrase={phrase}
                situationId={situation.id}
                starred={isPhraseFavourite(situation.id, phrase.id)}
                onToggleStar={() => togglePhrase(situation.id, phrase.id)}
              />
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

function Empty({ title, body }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-12 text-center">
      <p className="text-base font-medium text-ink">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
    </div>
  )
}
