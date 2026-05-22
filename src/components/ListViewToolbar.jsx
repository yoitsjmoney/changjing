const SORT_OPTIONS = [
  { id: 'manual', label: 'Custom' },
  { id: 'pinyin', label: 'A–Z 拼音' },
  { id: 'english', label: 'A–Z English' },
]

export default function ListViewToolbar({
  showImages,
  onShowImagesChange,
  sortMode,
  onSortModeChange,
  manualHint,
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {onShowImagesChange ? (
          <button
            type="button"
            onClick={() => onShowImagesChange(!showImages)}
            className={`chip ${showImages ? 'chip-active' : ''}`}
          >
            {showImages ? 'Images on' : 'Images off'}
          </button>
        ) : null}
        <span className="text-xs text-subtle">Sort</span>
        {SORT_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onSortModeChange?.(opt.id)}
            className={`chip ${sortMode === opt.id ? 'chip-active' : ''}`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {sortMode === 'manual' && manualHint ? (
        <p className="text-[11px] text-subtle">{manualHint}</p>
      ) : null}
    </div>
  )
}
