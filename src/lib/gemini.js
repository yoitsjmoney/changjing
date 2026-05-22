import { GoogleGenerativeAI } from '@google/generative-ai'

/**
 * Default: gemini-2.5-flash (gemini-2.0-flash is not available to new API users).
 * Override: VITE_GEMINI_MODEL=gemini-2.5-flash-lite
 */
function getModelId() {
  const id = import.meta.env.VITE_GEMINI_MODEL?.trim()
  return id || 'gemini-2.5-flash'
}

const MISSING_KEY_MESSAGE =
  'No Gemini API key. Open Settings and paste your key from Google AI Studio, or add VITE_GEMINI_API_KEY to .env for local dev.'

/** Build-time env (Netlify/local) or per-device key saved in Settings. */
export function resolveGeminiApiKey(settings = {}) {
  const fromEnv = import.meta.env.VITE_GEMINI_API_KEY?.trim()
  if (fromEnv) return fromEnv
  const fromSettings = settings.geminiApiKey?.trim()
  if (fromSettings) return fromSettings
  return ''
}

function formatApiError(err) {
  const raw = err?.message ?? String(err)
  if (
    /\b404\b/.test(raw) &&
    (/no longer available/i.test(raw) || /not found/i.test(raw))
  ) {
    return new Error(
      'This model ID is retired or unavailable for your account. Use VITE_GEMINI_MODEL=gemini-2.5-flash in .env (or gemini-2.5-flash-lite), restart dev, and try again. See https://ai.google.dev/gemini-api/docs/models',
    )
  }
  if (
    /\b429\b/.test(raw) ||
    /quota/i.test(raw) ||
    /resource_exhausted/i.test(raw)
  ) {
    return new Error(
      'Gemini quota or rate limit hit. Wait ~1 min and tap Retry. Or try VITE_GEMINI_MODEL=gemini-2.5-flash-lite in .env and restart. Limits: https://ai.google.dev/gemini-api/docs/rate-limits',
    )
  }
  return err instanceof Error ? err : new Error(raw)
}

function hskDescription(level) {
  if (level == null || level === 'no-limit' || level === '')
    return 'No set level'
  const n = Number(level)
  if (Number.isNaN(n)) return 'No set level'
  const labels = {
    1: 'Beginner (HSK 1)',
    2: 'Elementary (HSK 2)',
    3: 'Intermediate (HSK 3)',
    4: 'Upper-intermediate (HSK 4)',
    5: 'Advanced (HSK 5)',
    6: 'Advanced (HSK 6+)',
  }
  return labels[n] ?? 'No set level'
}

function personalityDescription(p) {
  const map = {
    'Friendly tutor':
      'Warm, encouraging, and clear; use gentle humor and praise effort.',
    'Strict teacher':
      'Formal and demanding; insist on accurate tones and word choice.',
    'Casual friend':
      'Relaxed and conversational; natural spoken Chinese and slang where appropriate.',
    'Patient grandparent':
      'Slow-paced, repetitive when helpful, and very reassuring.',
  }
  return map[p] ?? map['Friendly tutor']
}

function correctionDescription(m) {
  const map = {
    Always: 'Correct every error immediately and explicitly.',
    Gently: 'Correct important mistakes softly and briefly.',
    'Big mistakes only':
      'Only intervene when meaning is unclear or errors are major.',
    Never: 'Do not correct unless the student asks.',
  }
  return map[m] ?? map.Gently
}

function focusDescription(f) {
  const map = {
    'Free chat': 'Follow the student’s topic while weaving in useful Chinese.',
    'Vocab drill': 'Prioritise recycling situation vocabulary in replies.',
    'Grammar focus': 'Highlight sentence patterns and word order.',
    'Role-play': 'Stay in character for the situation and prompt dialogue.',
  }
  return map[f] ?? map['Free chat']
}

function ratioDescription(r) {
  const map = {
    'Full immersion': 'Chinese first; avoid English unless absolutely necessary.',
    'Help on request': 'Mostly Chinese; add English hints only when the student seems stuck.',
    Balanced: 'Mix Chinese with concise English glosses for harder words.',
    Beginner: 'Simple Chinese plus supportive English explanations.',
  }
  return map[r] ?? map['Help on request']
}

function lengthDescription(len) {
  const map = {
    Short: 'Short = 1–2 sentences in Chinese (still keep all three lines).',
    Medium: 'Medium = about 3–5 sentences worth of ideas across the three lines.',
    Detailed:
      'Detailed = richer Chinese reply and always include grammar notes after the format.',
  }
  return map[len] ?? map.Short
}

export function buildSystemPrompt(settings, situationMeta) {
  const situationLine =
    situationMeta && situationMeta.label
      ? `${situationMeta.label} (${situationMeta.chinese})`
      : 'General conversation'

  const situationHint =
    situationMeta && situationMeta.label
      ? 'Focus your vocabulary and examples on this situation.'
      : ''

  const studentHsk = hskDescription(settings.hskLevel)

  const prompt = `You are a Chinese language tutor. Your name is 小明 (Xiǎo Míng).

Current situation context: ${situationLine}
${situationHint ? `${situationHint}\n` : ''}
Student HSK level: ${studentHsk}
Personality: ${personalityDescription(settings.personality)}
Correction mode: ${correctionDescription(settings.correctionMode)}
Conversation focus: ${focusDescription(settings.conversationFocus)}
English ratio: ${ratioDescription(settings.englishRatio)}
Response length: ${lengthDescription(settings.responseLength)}

CRITICAL FORMATTING RULE — you must ALWAYS reply in this exact format with no exceptions:

[Your Chinese response here]
[Pinyin with tone marks for every syllable]
[English translation]
${settings.responseLength === 'Detailed' ? '\n📝 [Any grammar notes, vocab tips, or corrections — in English, plain text]\n' : '\n'}

Never reply in English only. Never omit the pinyin line. Never omit the translation.
If correcting the student, first acknowledge their attempt in the trilingual format,
then show the correction, also in trilingual format.`

  return prompt.trim()
}

function trimHistory(history, maxMessages = 30) {
  if (history.length <= maxMessages) return history
  return history.slice(history.length - maxMessages)
}

export async function sendGeminiMessage({
  settings,
  situationMeta,
  history,
  userText,
}) {
  const apiKey = resolveGeminiApiKey(settings)
  if (!apiKey) {
    throw new Error(MISSING_KEY_MESSAGE)
  }

  const genAI = new GoogleGenerativeAI(apiKey)
  const modelId = getModelId()
  const model = genAI.getGenerativeModel({
    model: modelId,
    systemInstruction: buildSystemPrompt(settings, situationMeta),
  })

  const trimmed = trimHistory(history, 30)
  const chat = model.startChat({
    history: trimmed.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
  })

  try {
    const result = await chat.sendMessage(userText)
    const response = result.response
    const text = response.text()
    return text ?? ''
  } catch (err) {
    throw formatApiError(err)
  }
}

function hasCjk(s) {
  return /[\u4e00-\u9fff]/.test(s || '')
}

/**
 * Model often wraps JSON in markdown fences or adds prose; extract a JSON object.
 */
function parseEnrichJsonFromText(raw) {
  const trimmed = (raw || '').trim()
  if (!trimmed) return {}
  const fence = /^```(?:json)?\s*([\s\S]*?)```/im.exec(trimmed)
  let inner = fence ? fence[1].trim() : trimmed
  if (!inner.startsWith('{')) {
    const start = inner.indexOf('{')
    const end = inner.lastIndexOf('}')
    if (start >= 0 && end > start) inner = inner.slice(start, end + 1)
  }
  return JSON.parse(inner)
}

function hskPackGuidance(level) {
  const n = level == null ? null : Number(level)
  if (n == null || Number.isNaN(n)) {
    return 'Match vocabulary and grammar to a practical everyday level (roughly HSK 3–4).'
  }
  return `Target HSK ${n}: use words and grammar appropriate for that level only.`
}

/**
 * @param {{ topic: string, hskLevel?: number | null, wordCount?: number, phraseCount?: number }} opts
 */
export async function generateSituationPack({
  topic,
  hskLevel = null,
  wordCount = 12,
  phraseCount = 8,
  settings = {},
}) {
  const apiKey = resolveGeminiApiKey(settings)
  if (!apiKey) {
    throw new Error(MISSING_KEY_MESSAGE)
  }

  const trimmed = (topic || '').trim()
  if (!trimmed) throw new Error('Enter a topic or situation to generate.')

  const prompt = `You are building a Chinese language learning "situation pack" for the app 场景 (Chǎngjǐng).

Topic / situation (English): "${trimmed}"
${hskPackGuidance(hskLevel)}

Return ONLY valid JSON (no markdown, no backticks) in this exact shape:

{
  "situation": {
    "emoji": "single emoji",
    "label": "short English title",
    "chinese": "2–4 character situation name in Chinese",
    "pinyin": "tone-mark pinyin for chinese"
  },
  "vocab": [
    {
      "chinese": "...",
      "pinyin": "...",
      "english": "...",
      "type": "noun" | "verb" | "adjective" | "adverb" | "other",
      "hsk": 1-6 or null,
      "tags": ["shopping", "polite"],
      "example": {
        "chinese": "short example sentence using the word",
        "pinyin": "...",
        "english": "..."
      }
    }
  ],
  "phrases": [
    {
      "chinese": "useful phrase for this situation",
      "pinyin": "...",
      "english": "...",
      "hsk": 1-6 or null,
      "tags": ["question", "polite"]
    }
  ]
}

Requirements:
- Exactly ${wordCount} vocab items and ${phraseCount} phrases.
- Vocab items must be single words or short 2-character compounds, not full sentences.
- Phrases must be natural spoken Chinese someone would use in this situation.
- Every item needs accurate tone-mark pinyin.
- Tags: pick from question, greeting, polite, cooking, directions, shopping, time, family, weather, transport (or similar short labels).
- Situation emoji must fit the topic.

Return only JSON.`

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: getModelId() })
  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text()?.trim() || '{}'
    let parsed
    try {
      parsed = parseEnrichJsonFromText(text)
    } catch {
      throw new Error('Could not read the generated pack. Try again with a simpler topic.')
    }

    const situation = parsed.situation || {}
    const vocab = Array.isArray(parsed.vocab) ? parsed.vocab : []
    const phrases = Array.isArray(parsed.phrases) ? parsed.phrases : []

    if (!situation.chinese || vocab.length === 0) {
      throw new Error('The model returned an incomplete pack. Try again.')
    }

    return {
      situation: {
        emoji: typeof situation.emoji === 'string' ? situation.emoji.trim() : '📚',
        label: typeof situation.label === 'string' ? situation.label.trim() : trimmed,
        chinese: String(situation.chinese).trim(),
        pinyin: typeof situation.pinyin === 'string' ? situation.pinyin.trim() : '',
      },
      vocab: vocab.slice(0, wordCount).map((w, i) => ({
        chinese: String(w.chinese || '').trim(),
        pinyin: String(w.pinyin || '').trim(),
        english: String(w.english || '').trim(),
        type: w.type || 'other',
        hsk: w.hsk ?? w.hskEstimate ?? null,
        tags: Array.isArray(w.tags) ? w.tags : [],
        example: w.example?.chinese ? w.example : null,
        _key: `gen-v-${i}`,
      })),
      phrases: phrases.slice(0, phraseCount).map((p, i) => ({
        chinese: String(p.chinese || '').trim(),
        pinyin: String(p.pinyin || '').trim(),
        english: String(p.english || '').trim(),
        hsk: p.hsk ?? null,
        tags: Array.isArray(p.tags) ? p.tags : [],
        _key: `gen-p-${i}`,
      })),
    }
  } catch (err) {
    throw formatApiError(err)
  }
}

export async function enrichUserInput(userText, settings = {}) {
  const apiKey = resolveGeminiApiKey(settings)
  if (!apiKey) {
    throw new Error(MISSING_KEY_MESSAGE)
  }
  const prompt = `The user has entered the following text: "${userText}"

Detect whether this is Chinese or English. Then return ONLY a valid JSON object with no markdown, no backticks, no preamble, in this exact shape:

{
  "chinese": "...",
  "pinyin": "...",
  "english": "...",
  "detectedType": "word" | "phrase",
  "wordType": "noun" | "verb" | "adjective" | "adverb" | "other" | null,
  "hskEstimate": 1-6 or null,
  "example": {
    "chinese": "...",
    "pinyin": "...",
    "english": "..."
  },
  "suggestedTags": ["question", "greeting", "polite", "cooking", "directions", "shopping", "time", "family", "weather", "transport"]
}

If the input is a single word or two words, set detectedType to "word". If it is a sentence or more, set detectedType to "phrase" and set wordType and hskEstimate to null.
The example field should only be populated if detectedType is "word".
Return only valid JSON. Nothing else.`
  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: getModelId() })
  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text()?.trim() || '{}'
    let parsed
    try {
      parsed = parseEnrichJsonFromText(text)
    } catch {
      throw new Error(
        'Could not read enrichment result. Try again, or shorten your input.',
      )
    }
    const input = userText.trim()
    let chinese = typeof parsed.chinese === 'string' ? parsed.chinese.trim() : ''
    if (!chinese && hasCjk(input)) chinese = input
    const pinyin = typeof parsed.pinyin === 'string' ? parsed.pinyin.trim() : ''
    const english = typeof parsed.english === 'string' ? parsed.english.trim() : ''
    const detected = parsed.detectedType === 'phrase' ? 'phrase' : 'word'
    return {
      ...parsed,
      chinese,
      pinyin,
      english,
      detectedType: detected,
      suggestedTags: Array.isArray(parsed.suggestedTags) ? parsed.suggestedTags : [],
      example: detected === 'word' ? parsed.example ?? null : null,
    }
  } catch (err) {
    throw formatApiError(err)
  }
}
