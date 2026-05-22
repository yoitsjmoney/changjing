import { useEffect, useState } from 'react'
import { useDB } from '../hooks/useDB.js'
import { getAllSituations } from '../lib/userContent.js'

export default function SituationPicker({ multiple = false, value, onChange }) {
  const db = useDB()
  const [items, setItems] = useState([])

  useEffect(() => {
    let active = true
    async function load() {
      const all = await getAllSituations(db)
      if (active) setItems(all)
    }
    load()
    return () => {
      active = false
    }
  }, [db])

  function isActive(id) {
    if (multiple) return Array.isArray(value) && value.includes(id)
    return value === id
  }

  function handleTap(id) {
    if (!multiple) {
      onChange?.(id)
      return
    }
    const current = Array.isArray(value) ? value : []
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    onChange?.(next)
  }

  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
      {items.map((sit) => (
        <button
          key={sit.id}
          type="button"
          onClick={() => handleTap(sit.id)}
          className={`shrink-0 rounded-full border px-3 py-1 text-xs ${
            isActive(sit.id)
              ? 'chip-active'
              : 'border-border bg-surface text-ink-muted'
          }`}
        >
          {sit.emoji ? `${sit.emoji} ` : ''}
          {sit.label}
        </button>
      ))}
    </div>
  )
}

