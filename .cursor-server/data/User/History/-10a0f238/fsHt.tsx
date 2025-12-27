import React from 'react'
import ReactDOM from 'react-dom/client'
// Utiliser la V3 avec toutes les fonctionnalités
import AppModernV3 from './components/AppModernV3'
// Ou utiliser V2 : import AppModern from './components/AppModern'
// Ou utiliser l'ancienne App : import App from './legacy/App'
import './styles.css'
import './styles-responsive.css'
import './styles/mobile-broadcast.css'

// Marquer le body comme chargé pour éviter le FOUC
document.body.classList.add('loaded')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppModernV3 />
  </React.StrictMode>,
)
