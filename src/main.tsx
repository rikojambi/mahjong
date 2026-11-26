import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { GameDataProvider } from './hooks/useGameData'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Elemen #root tidak ditemukan.')

createRoot(root).render(
  <StrictMode>
    <GameDataProvider>
      <App />
    </GameDataProvider>
  </StrictMode>
)
