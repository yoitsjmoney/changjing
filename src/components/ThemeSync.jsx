import { useEffect } from 'react'
import { useSettings } from '../hooks/useSettings.js'
import { applyAppearance } from '../lib/theme.js'

export default function ThemeSync() {
  const { settings } = useSettings()
  const themeMode = settings.themeMode ?? 'system'
  const accentColor = settings.accentColor ?? 'coral'

  useEffect(() => {
    applyAppearance({ themeMode, accentColor })
  }, [themeMode, accentColor])

  useEffect(() => {
    if (themeMode !== 'system') return undefined
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyAppearance({ themeMode: 'system', accentColor })
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [themeMode, accentColor])

  return null
}
