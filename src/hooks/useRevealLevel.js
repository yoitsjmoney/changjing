import { useCallback, useState } from 'react'

/**
 * Tap cycle: 0 = Chinese only, 1 = + pinyin, 2 = + English, then back to 0.
 * @returns {[0 | 1 | 2, () => void, () => void]} level, cycle, reset
 */
export function useRevealLevel() {
  const [level, setLevel] = useState(0)
  const cycle = useCallback(() => {
    setLevel((n) => (n + 1) % 3)
  }, [])
  const reset = useCallback(() => setLevel(0), [])
  return [level, cycle, reset]
}
