import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { STORE } from './data.js'
import './styles.css'
import './admin.css'

class Guard extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="track-missing" style={{ padding: '60px 16px' }}>
        <h1>Something went wrong on this page.</h1>
        <p>Reload to try again, or order by phone: <a href={`tel:${STORE.tel}`}>{STORE.phone}</a>.</p>
        <button type="button" className="cta" onClick={() => window.location.reload()}>Reload</button>
      </div>
    )
  }
}

// links from the earlier version looked like /#/admin
if (window.location.hash.startsWith('#/')) window.history.replaceState(null, '', window.location.hash.slice(1))

// A page left open during an update asks for files that are gone. Load the new version, once a minute at most.
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('jhn.reloaded') || 0) < 60000) return
    sessionStorage.setItem('jhn.reloaded', String(Date.now()))
  } catch { return }
  e.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')).render(<Guard><App /></Guard>)
