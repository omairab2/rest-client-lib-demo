import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const root = createRoot(document.getElementById('root')!)

async function start() {
  try {
    const { startMocks } = await import('mock-api/browser')
    await startMocks(import.meta.env.BASE_URL)
  } catch (error) {
    console.error('No se pudo iniciar la API simulada de Cuentas.', error)
    root.render(
      <div className="request-feedback request-error" role="alert">
        <p>No se pudo iniciar la demo de Cuentas.</p>
        <button type="button" onClick={() => window.location.reload()}>Reintentar</button>
      </div>,
    )
    return
  }

  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void start()
