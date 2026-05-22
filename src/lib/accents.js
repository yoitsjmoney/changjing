export const ACCENT_OPTIONS = [
  { id: 'coral', label: 'Coral', swatch: '#e8573c' },
  { id: 'teal', label: 'Teal', swatch: '#0d9488' },
  { id: 'jade', label: 'Jade', swatch: '#059669' },
]

const STORAGE_KEY = 'changjing-accent'

/** @param {'coral' | 'teal' | 'jade'} accentId */
export function applyAccent(accentId) {
  const id = ACCENT_OPTIONS.some((a) => a.id === accentId) ? accentId : 'coral'
  document.documentElement.dataset.accent = id
  try {
    localStorage.setItem(STORAGE_KEY, id)
  } catch {
    /* private browsing */
  }
  return id
}

export function getBootAccent() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return ACCENT_OPTIONS.some((a) => a.id === stored) ? stored : 'coral'
  } catch {
    return 'coral'
  }
}
