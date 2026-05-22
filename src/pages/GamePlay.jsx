import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { getGame, gameSetupPath } from '../games/registry.js'
import { parseScopeFromSearchParams } from '../lib/gameScope.js'

export default function GamePlay() {
  const { gameId, variantId } = useParams()
  const [searchParams] = useSearchParams()
  const game = gameId ? getGame(gameId) : null
  const scope = parseScopeFromSearchParams(searchParams)

  if (!game || !scope) {
    return <Navigate to={gameId ? gameSetupPath(gameId, variantId) : '/games'} replace />
  }

  if (game.variants?.length) {
    const valid = game.variants.some((v) => v.id === variantId)
    if (!valid) return <Navigate to="/games" replace />
  } else if (variantId) {
    return <Navigate to="/games" replace />
  }

  if (scope.type === 'situations' && scope.situationIds.length === 0) {
    return <Navigate to={gameSetupPath(gameId, variantId)} replace />
  }

  const countRaw = searchParams.get('count')
  const parsed = countRaw ? Number.parseInt(countRaw, 10) : undefined
  const wordCount = Number.isFinite(parsed) ? parsed : undefined

  const Play = game.Play
  return <Play scope={scope} variantId={variantId} wordCount={wordCount} />
}
