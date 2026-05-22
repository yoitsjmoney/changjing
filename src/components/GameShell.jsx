import { Link } from 'react-router-dom'
import BottomNav from './BottomNav.jsx'

export default function GameShell({ title, scopeLabel, subtitle, children }) {
  return (
    <div className="page-shell-narrow pb-28">
      <header className="page-header-static py-3">
        <Link to="/games" className="link-back">
          ← Games
        </Link>
        <div className="mt-2 min-w-0">
          <h1 className="text-lg font-bold text-ink">{title}</h1>
          {scopeLabel ? (
            <p className="text-xs text-ink-muted">{scopeLabel}</p>
          ) : null}
          {subtitle ? (
            <p className="text-xs text-subtle">{subtitle}</p>
          ) : null}
        </div>
      </header>
      <main className="px-4 py-4">{children}</main>
      <BottomNav />
    </div>
  )
}
