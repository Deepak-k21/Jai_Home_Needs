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

// let staff type yoursite/admin or yoursite/counter without the #
const staff = window.location.pathname.match(/^\/(admin|counter)\/?$/i)
if (staff) window.history.replaceState(null, '', `/#/${staff[1].toLowerCase()}`)

createRoot(document.getElementById('root')).render(<Guard><App /></Guard>)
