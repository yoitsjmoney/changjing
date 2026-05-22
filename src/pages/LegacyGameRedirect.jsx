import { Navigate, useParams } from 'react-router-dom'
import { gameSetupPathWithPreset } from '../games/registry.js'

/** Old URLs: /s/:situationId/games/... → new setup with situation preset. */
export default function LegacyGameRedirect() {
  const { situationId, gameId, variantId } = useParams()
  if (!situationId) return <Navigate to="/games" replace />
  if (!gameId) return <Navigate to={`/games?situations=${situationId}`} replace />
  return (
    <Navigate
      to={gameSetupPathWithPreset(gameId, situationId, variantId)}
      replace
    />
  )
}
