const TONE_PAIRS = [
  ['ā', 'a'], ['á', 'a'], ['ǎ', 'a'], ['à', 'a'],
  ['ē', 'e'], ['é', 'e'], ['ě', 'e'], ['è', 'e'],
  ['ī', 'i'], ['í', 'i'], ['ǐ', 'i'], ['ì', 'i'],
  ['ō', 'o'], ['ó', 'o'], ['ǒ', 'o'], ['ò', 'o'],
  ['ū', 'u'], ['ú', 'u'], ['ǔ', 'u'], ['ù', 'u'],
  ['ǖ', 'v'], ['ǘ', 'v'], ['ǚ', 'v'], ['ǜ', 'v'], ['ü', 'v'],
]

/** Normalize pinyin for comparison: lowercase, no tones, no spaces/punctuation. */
export function normalizePinyin(input) {
  let s = (input || '').toLowerCase().trim()
  for (const [tone, base] of TONE_PAIRS) {
    s = s.split(tone).join(base)
  }
  return s
    .replace(/[^a-z0-9]/g, '')
    .replace(/u:/g, 'v')
}

export function pinyinMatches(userInput, expected) {
  const a = normalizePinyin(userInput)
  const b = normalizePinyin(expected)
  if (!a || !b) return false
  return a === b
}
