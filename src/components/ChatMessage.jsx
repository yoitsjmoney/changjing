import SpeakButton from './SpeakButton.jsx'
import { parseAssistantReply } from '../lib/parseAssistantReply.js'
import { useRevealLevel } from '../hooks/useRevealLevel.js'
import SaveFromChatPanel from './SaveFromChatPanel.jsx'
import { useState } from 'react'

/** Tap cycle: 0 = Chinese only → 1 = pinyin above Hanzi → 2 = English below Hanzi (+ optional note). */
export default function ChatMessage({ role, content, situationId }) {
  const isUser = role === 'user'
  const [reveal, cycleReveal] = useRevealLevel()
  const [showSave, setShowSave] = useState(false)

  if (isUser) {
    return (
      <div className="flex justify-end px-1 py-1">
        <div className="max-w-[90%] rounded-2xl rounded-br-sm border border-border bg-coral-light px-3.5 py-2.5 text-[15px] leading-snug text-ink">
          {content}
        </div>
      </div>
    )
  }

  const { chinese, pinyin, english, note } = parseAssistantReply(content)
  const displayZh = chinese || content

  return (
    <div className="flex justify-start px-1 py-1">
      <div className="card max-w-[92%] rounded-2xl rounded-bl-sm px-3.5 py-3">
        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={cycleReveal}
            className="min-w-0 flex-1 space-y-1 rounded-lg px-0.5 py-0.5 text-left hover:bg-surface-hover"
            aria-label={
              reveal === 0
                ? 'Show pinyin above'
                : reveal === 1
                  ? 'Show English below'
                  : 'Hide pinyin and English'
            }
          >
            {reveal >= 1 && (pinyin || english) ? (
              <p className="pinyin-text text-[15px] leading-snug">{pinyin}</p>
            ) : null}
            <p className="font-chinese text-[17px] font-semibold leading-snug text-ink">{displayZh}</p>
            {reveal >= 2 && (pinyin || english) ? (
              <p className="text-[14px] leading-snug text-ink-muted">{english}</p>
            ) : null}
            {reveal >= 2 && note ? (
              <p className="mt-2 border-l-2 border-border pl-3 text-[13px] leading-relaxed text-ink-muted">
                {note}
              </p>
            ) : null}
          </button>
          <div onClick={(e) => e.stopPropagation()} className="shrink-0">
            <SpeakButton text={displayZh} label="Speak Chinese reply" />
            <button
              type="button"
              onClick={() => setShowSave((v) => !v)}
              className="mt-1 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-ink-faint"
              aria-label="Save from this message"
            >
              🔖
            </button>
          </div>
        </div>
        {showSave ? (
          <SaveFromChatPanel
            parsed={{ chinese, pinyin, english }}
            defaultSituationId={situationId}
            onDone={() => setShowSave(false)}
          />
        ) : null}
      </div>
    </div>
  )
}
