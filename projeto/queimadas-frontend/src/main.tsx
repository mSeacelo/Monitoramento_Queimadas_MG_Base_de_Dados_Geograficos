import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './estilos/app.css'
import App from './App.tsx'
import { FiltrosProvider } from './estado/FiltrosContext.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FiltrosProvider>
      <App />
    </FiltrosProvider>
  </StrictMode>,
)
