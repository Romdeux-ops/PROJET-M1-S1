import '@/styles/globals.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from '@/app/providers'

async function enableMocks() {
  if (import.meta.env.VITE_ENABLE_MOCKS !== 'true') return
  const { worker } = await import('@/mocks/browser')
  await worker.start({ onUnhandledRequest: 'bypass', quiet: true })
}

/** Service worker : build de production uniquement, et jamais avec l'API simulee (MSW a le sien). */
function registerOfflineSupport() {
  if (!import.meta.env.PROD || import.meta.env.VITE_ENABLE_MOCKS === 'true') return
  void import('@/lib/pwa').then(({ registerServiceWorker }) => registerServiceWorker())
  void import('@/lib/install-prompt').then(({ initInstallPrompt }) => initInstallPrompt())
}

registerOfflineSupport()

void enableMocks().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
