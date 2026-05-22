import { FIXED_TAGS } from '../lib/userContent.js'

export default function TagPicker({ value = [], onChange }) {
  function toggle(tag) {
    const next = value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]
    onChange?.(next)
  }

  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
      {FIXED_TAGS.map((tag) => (
        <button
          key={tag}
          type="button"
          onClick={() => toggle(tag)}
          className={`shrink-0 rounded-full border px-2.5 py-1 text-xs ${
            value.includes(tag)
              ? 'chip-active'
              : 'border-border bg-surface text-ink-muted'
          }`}
        >
          {tag}
        </button>
      ))}
    </div>
  )
}

