import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import store from './store'
import { db } from './shared/services/db'
import { seedDatabase } from './shared/services/seedData'
import './index.css'
import App from './App.jsx'

// Register service worker for PWA
import { registerSW } from 'virtual:pwa-register'

const updateSW = registerSW({
  onOfflineReady() {
    console.log('hemat is ready to work offline')
  },
  onNeedRefresh() {
    // Auto-update: immediately update when new content available
    updateSW(true)
  },
})

seedDatabase(db)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
