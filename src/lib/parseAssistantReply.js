export function parseAssistantReply(text) {
  const lines = (text ?? '').split(/\r?\n/).map((l) => l.trim())
  const nonempty = lines.filter(Boolean)
  const chinese = nonempty[0] ?? ''
  const pinyin = nonempty[1] ?? ''
  const english = nonempty[2] ?? ''
  let note = ''
  const noteIdx = nonempty.findIndex((l) => l.startsWith('📝'))
  if (noteIdx >= 0) {
    note = nonempty
      .slice(noteIdx)
      .join('\n')
      .replace(/^📝\s*/, '')
      .trim()
  } else if (nonempty.length > 3) {
    note = nonempty.slice(3).join('\n').trim()
  }
  return { chinese, pinyin, english, note, raw: text }
}
