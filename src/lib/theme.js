import { applyAccent } from './accents.js'

const STORAGE_KEY = 'changjing-theme'

const THEME_COLORS = {
  light: '#f7f4f0',
  dark: '#12100e',
}

/** @param {'light' | 'dark' | 'system'} mode */
export function resolveTheme(mode) {
  if (mode === 'dark') return 'dark'
  if (mode === 'light') return 'light'
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** @param {'light' | 'dark' | 'system'} mode */
export function applyTheme(mode) {
  const preference = mode || 'system'
  const resolved = resolveTheme(preference)
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.dataset.theme = resolved
  try {
    localStorage.setItem(STORAGE_KEY, preference)
  } catch {
    /* private browsing */
  }
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_COLORS[resolved])
  return resolved
}

/**
 * @param {{ themeMode?: 'light' | 'dark' | 'system', accentColor?: 'coral' | 'teal' | 'jade' }} options
 */
export function applyAppearance({ themeMode = 'system', accentColor = 'coral' } = {}) {
  applyTheme(themeMode)
  applyAccent(accentColor)
}

export function getBootThemePreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) || 'system'
  } catch {
    return 'system'
  }
}
