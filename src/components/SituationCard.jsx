import { Link } from 'react-router-dom'

import { useRevealLevel } from '../hooks/useRevealLevel.js'



export default function SituationCard({

  situation,

  wordCount,

  manualReorder = false,

  onMoveUp,

  onMoveDown,

  onDragStart,

  onDragOver,

  onDrop,

}) {

  const [reveal, cycleReveal] = useRevealLevel()



  return (

    <div

      className={`card flex flex-col ${

        manualReorder ? 'cursor-grab active:cursor-grabbing' : ''

      }`}

      draggable={manualReorder}

      onDragStart={onDragStart}

      onDragOver={onDragOver}

      onDrop={onDrop}

    >

      <div className="h-1 bg-gradient-to-r from-coral/80 via-coral to-coral/40" aria-hidden />

      {manualReorder ? (

        <div className="flex justify-end gap-1 px-2 pt-2">

          <button

            type="button"

            onClick={onMoveUp}

            className="rounded-lg border border-border bg-surface px-1.5 py-0.5 text-[10px] text-ink-faint hover:bg-surface-hover"

            aria-label="Move earlier"

          >

            ↑

          </button>

          <button

            type="button"

            onClick={onMoveDown}

            className="rounded-lg border border-border bg-surface px-1.5 py-0.5 text-[10px] text-ink-faint hover:bg-surface-hover"

            aria-label="Move later"

          >

            ↓

          </button>

        </div>

      ) : null}

      <Link

        to={`/s/${situation.id}`}

        className="card-interactive flex flex-col p-4 pb-2 shadow-none hover:shadow-none"

      >

        <div className="flex items-start justify-between gap-2">

          <span className="text-3xl leading-none drop-shadow-sm" aria-hidden>

            {situation.emoji}

          </span>

          <span className="badge-pill">{wordCount} words</span>

        </div>

        <p className="font-chinese mt-3 text-lg font-semibold text-ink">{situation.chinese}</p>

      </Link>

      <button

        type="button"

        onClick={cycleReveal}

        className="border-t border-border px-4 pb-3 pt-2 text-left text-sm transition-colors hover:bg-surface-hover"

        aria-label={

          reveal === 0

            ? 'Show pinyin'

            : reveal === 1

              ? 'Show English label'

              : 'Hide pinyin and English'

        }

      >

        {reveal >= 1 ? <p className="pinyin-text">{situation.pinyin}</p> : null}

        {reveal >= 2 ? (

          <p className="mt-1 text-sm text-ink-muted">{situation.label}</p>

        ) : null}

      </button>

    </div>

  )

}

