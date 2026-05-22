import { Link } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'
import { gameSetupPath, getSituationGames } from '../games/registry.js'

function GameCard({ game }) {
  if (game.variants?.length) {
    return (
      <div className="card p-5">
        <h3 className="text-lg font-semibold text-ink">{game.title}</h3>
        <p className="mt-1 text-sm text-ink-muted">{game.description}</p>
        <div className="mt-4 flex flex-col gap-2">
          {game.variants.map((v) => (
            <Link
              key={v.id}
              to={gameSetupPath(game.id, v.id)}
              className="card-interactive rounded-xl border border-border/80 px-3.5 py-3 text-sm shadow-none hover:border-coral/30 hover:bg-coral-light"
            >
              <span className="font-semibold text-coral">{v.title}</span>
              <span className="mt-0.5 block text-xs font-normal text-ink-muted">
                {v.description}
              </span>
            </Link>
          ))}
        </div>
      </div>
    )
  }

  return (
    <Link to={gameSetupPath(game.id)} className="card-interactive block p-5">
      <h3 className="text-lg font-semibold text-ink">{game.title}</h3>
      <p className="mt-1 text-sm text-ink-muted">{game.description}</p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-coral">
        Play
        <span aria-hidden>→</span>
      </span>
    </Link>
  )
}

export default function GamesHub() {
  const situationGames = getSituationGames()

  return (
    <div className="page-shell-narrow">
      <header className="page-header-static">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Games</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pick a game, then choose which situations to practice.
        </p>
      </header>
      <main className="space-y-4 px-4 py-5">
        {situationGames.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </main>
      <BottomNav />
    </div>
  )
}
