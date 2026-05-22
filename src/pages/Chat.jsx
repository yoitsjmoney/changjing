import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'
import ChatMessage from '../components/ChatMessage.jsx'
import { useSettings } from '../hooks/useSettings.js'
import { getSituation } from '../lib/content.js'
import { sendGeminiMessage } from '../lib/gemini.js'

function TypingDots() {
  return (
    <div className="flex justify-start px-1 py-1">
      <div className="card flex gap-1 px-4 py-3">
        <span className="h-2 w-2 animate-bounce rounded-full bg-coral/50 [animation-delay:-0.2s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-coral/50 [animation-delay:-0.1s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-coral/50" />
      </div>
    </div>
  )
}

export default function Chat() {
  const { situationId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { settings } = useSettings()

  const resolvedSituation = situationId ? getSituation(situationId) : undefined
  const situationMeta = resolvedSituation ?? null

  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const listEndRef = useRef(null)
  const messagesRef = useRef(messages)
  const abortSendRef = useRef(0)

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const runAssistant = useCallback(
    async (historyBeforeSend, userText) => {
      const sendId = ++abortSendRef.current
      setError(null)
      setLoading(true)
      try {
        const text = await sendGeminiMessage({
          settings,
          situationMeta,
          history: historyBeforeSend,
          userText,
        })
        if (sendId !== abortSendRef.current) return
        setMessages((prev) => [...prev, { role: 'assistant', content: text }])
      } catch (e) {
        if (sendId !== abortSendRef.current) return
        setError(e instanceof Error ? e.message : 'Something went wrong.')
      } finally {
        if (sendId === abortSendRef.current) setLoading(false)
      }
    },
    [settings, situationMeta],
  )

  useEffect(() => {
    const prefill = location.state?.prefilledChinese
    if (!prefill || typeof prefill !== 'string') return undefined

    const trimmed = prefill.trim()
    if (!trimmed) return undefined

    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: {},
    })

    const prior = [...messagesRef.current]
    setMessages([...prior, { role: 'user', content: trimmed }])
    runAssistant(prior, trimmed)

    return undefined
  }, [location.state, location.pathname, location.search, navigate, runAssistant])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    const prior = [...messagesRef.current]
    setMessages([...prior, { role: 'user', content: text }])
    await runAssistant(prior, text)
  }

  if (situationId && !resolvedSituation) {
    return <Navigate to="/chat" replace />
  }

  function clearContext() {
    navigate('/chat')
  }

  function clearInput() {
    setInput('')
  }

  async function retryLast() {
    const lastUserIdx = [...messages]
      .map((m, i) => ({ m, i }))
      .filter((x) => x.m.role === 'user')
      .pop()?.i
    if (lastUserIdx == null) return
    const lastUser = messages[lastUserIdx]
    const prior = messages.slice(0, lastUserIdx)
    setMessages(prior)
    setError(null)
    await runAssistant(prior, lastUser.content)
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col pb-28">
      <header className="page-header">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="link-back">
            ← Home
          </Link>
          <span className="text-sm font-semibold text-ink">小明 · Tutor</span>
          <span className="w-12" aria-hidden />
        </div>
        {situationMeta ? (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-full border border-border bg-coral-light/50 px-3 py-1.5 text-xs">
            <span className="truncate text-ink-muted">
              Context: {situationMeta.label}{' '}
              <span className="font-chinese text-ink">{situationMeta.chinese}</span>
            </span>
            <button
              type="button"
              className="shrink-0 rounded-full px-2 py-0.5 text-ink-faint hover:bg-surface hover:text-ink"
              onClick={clearContext}
              aria-label="Clear situation context"
            >
              ×
            </button>
          </div>
        ) : null}
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4">
        {messages.length === 0 && !loading ? (
          <p className="px-2 py-8 text-center text-sm text-ink-muted">
            Ask anything in Chinese or English. Replies are in Chinese—tap a message to
            show pinyin, then English.
          </p>
        ) : null}
        {messages.map((m, i) => (
          <ChatMessage
            key={`${m.role}-${i}`}
            role={m.role}
            content={m.content}
            situationId={situationId || 'general'}
          />
        ))}
        {loading ? <TypingDots /> : null}
        <div ref={listEndRef} />
      </div>

      {error ? (
        <div className="border-t border-red-100 bg-red-50 px-4 py-2 text-sm text-red-800">
          <div className="flex flex-wrap items-center gap-2">
            <span>{error}</span>
            <button
              type="button"
              className="rounded-lg bg-surface px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200 dark:text-red-300 dark:ring-red-800"
              onClick={retryLast}
            >
              Retry
            </button>
          </div>
        </div>
      ) : null}

      <div className="sticky bottom-[4.5rem] border-t border-border/80 bg-surface/95 px-3 py-3 backdrop-blur-sm">
        <div className="card flex gap-2 p-2 shadow-none">
          <textarea
            rows={2}
            className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none placeholder:text-subtle"
            placeholder="Type a message…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
          />
          <div className="flex flex-col gap-1">
            <button
              type="button"
              className="rounded-lg px-2 py-1 text-xs text-ink-faint hover:bg-surface-hover"
              onClick={clearInput}
            >
              Clear
            </button>
            <button
              type="button"
              disabled={loading || !input.trim()}
              onClick={handleSend}
              className="btn-primary px-3 py-2 disabled:opacity-40"
            >
              Send
            </button>
          </div>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}
