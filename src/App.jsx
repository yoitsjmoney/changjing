import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ThemeSync from './components/ThemeSync.jsx'
import Home from './pages/Home.jsx'
import Situation from './pages/Situation.jsx'
import Chat from './pages/Chat.jsx'
import Settings from './pages/Settings.jsx'
import Favourites from './pages/Favourites.jsx'
import Library from './pages/Library.jsx'
import GamesHub from './pages/GamesHub.jsx'
import GameSetup from './pages/GameSetup.jsx'
import GamePlay from './pages/GamePlay.jsx'
import LegacyGameRedirect from './pages/LegacyGameRedirect.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <ThemeSync />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/games" element={<GamesHub />} />
        <Route path="/games/:gameId" element={<GameSetup />} />
        <Route path="/games/:gameId/:variantId" element={<GameSetup />} />
        <Route path="/games/:gameId/play" element={<GamePlay />} />
        <Route path="/games/:gameId/:variantId/play" element={<GamePlay />} />
        <Route path="/s/:situationId/games" element={<LegacyGameRedirect />} />
        <Route path="/s/:situationId/games/:gameId" element={<LegacyGameRedirect />} />
        <Route
          path="/s/:situationId/games/:gameId/:variantId"
          element={<LegacyGameRedirect />}
        />
        <Route path="/s/:situationId" element={<Situation />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/chat/:situationId" element={<Chat />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/favourites" element={<Favourites />} />
        <Route path="/library" element={<Library />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
