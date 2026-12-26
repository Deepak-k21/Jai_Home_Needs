// Counter screen for shop staff: new orders arrive here by themselves.
import React, { useEffect, useRef, useState } from 'react'
import { inr, STORE, isUpi, payLabel } from './data.js'
import { useOrders, changeOrder, loadProof, signOut, STAGES, dayTime } from './store.js'

const NEXT = {
  deliver: ['Mark packed', 'Hand to rider', 'Mark delivered'],
  pickup: ['Start packing', 'Mark ready', 'Mark collected'],
}

export function Proof({ id }) {
  const [state, setState] = useState('')
  const [url, setUrl] = useState(null)
  const open = async () => {
    setState('Opening…')
    try { const u = await loadProof(id); setUrl(u); setState(u ? '' : 'The screenshot is older than 30 days and was removed.') } catch (e) { setState(e.message) }
  }
  return (
    <>
      <button type="button" className="link" onClick={open}>{state || 'See payment screenshot'}</button>
      {url && (
        <div className="proof-view" role="dialog" aria-modal="true" aria-label={`Payment screenshot for ${id}`} onClick={() => setUrl(null)}>
          <img src={url} alt={`Payment screenshot for ${id}`} />
          <button type="button" className="btn-line" autoFocus>Close</button>
        </div>
      )}
    </>
  )
}

function Ticket({ o }) {
  const [busy, setBusy] = useState(false)
  const s = o.stage
  const upi = isUpi(o.pay)
  const change = async (c) => { setBusy(true); await changeOrder(o.id, c); setBusy(false) }
  return (
    <article className={`ticket st-${s}`}>
      <header>
        <span className="t-id tnum">{o.id}</span>
        <span className={`t-mode ${o.mode}`}>{o.mode === 'pickup' ? 'PICKUP' : 'DELIVERY'}</span>
      </header>
      <p className="t-who">{o.customer.name} · <a href={`tel:+91${o.customer.phone}`} className="tnum">{o.customer.phone}</a></p>
      {o.mode === 'deliver' && <p className="t-addr">{o.customer.door}, {o.customer.street}, {o.area.name}{o.customer.landmark ? ` (${o.customer.landmark})` : ''}</p>}
      <ul>
        {o.items.map((it) => <li key={it.id}><span className="tnum">{it.q}×</span> {it.brand} {it.name} <small>{it.size}</small></li>)}
      </ul>
      {o.bag && <p className="t-flag">Pack in manjapai cloth bag</p>}
      {o.customer.note && <p className="t-flag">Note: {o.customer.note}</p>}
      <footer>
        <span className="tnum">{inr(o.totals.grand)} · {payLabel(o.pay, o.mode)}</span>
        <span className="t-time tnum">{dayTime(o.createdAt)}</span>
      </footer>
      {o.when !== 'now' && <p className="t-who">For {o.when}</p>}
      {upi && !o.cancelled && (
        <>
          <Proof id={o.id} />
          <label className={`t-paid ${o.paid ? 'ok' : ''}`}>
            <input type="checkbox" checked={o.paid} disabled={busy || s > 0} onChange={(e) => change({ paid: e.target.checked })} />
            <span>{o.paid ? 'Payment received' : 'Tick once the money shows in your bank or UPI app'}</span>
          </label>
        </>
      )}
      <div className="t-stage">
        <span>{o.cancelled ? 'Cancelled' : STAGES[o.mode][s]}</span>
        {s < 3 && !o.cancelled && <button type="button" disabled={busy || (upi && !o.paid)} onClick={() => change({ stage: s + 1 })}>{NEXT[o.mode][s]}</button>}
      </div>
      {s < 3 && !o.cancelled && (
        <div className="t-more">
          <a className="link" href={`tel:+91${o.customer.phone}`}>Call customer</a>
          <button type="button" className="link" disabled={busy} onClick={() => { if (confirm(`Cancel ${o.id}? The customer will see it as cancelled and the items go back into stock.`)) change({ cancel: true }) }}>Cancel order</button>
        </div>
      )}
    </article>
  )
}

/** a short two-note chime for new orders; browsers allow sound only after the first tap on the page */
function useChime(orders, ready) {
  const ctx = useRef(null)
  const seen = useRef(null)
  const [muted, setMuted] = useState(true)
  useEffect(() => {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const c = ctx.current = new AC()
    const sync = () => setMuted(c.state !== 'running')
    const wake = () => c.resume().then(sync).catch(() => {})
    c.onstatechange = sync; sync()
    document.addEventListener('pointerdown', wake)
    return () => { document.removeEventListener('pointerdown', wake); c.close() }
  }, [])
  useEffect(() => {
    if (!ready) return
    const fresh = seen.current && orders.some((o) => !seen.current.has(o.id))
    seen.current = new Set(orders.map((o) => o.id))
    const c = ctx.current
    if (!fresh || c?.state !== 'running') return
    [[660, 0], [880, 0.18], [660, 0.5], [880, 0.68]].forEach(([hz, at]) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at
      o.frequency.value = hz; o.connect(g).connect(c.destination)
      g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
      o.start(t); o.stop(t + 0.3)
    })
  }, [orders, ready])
  return muted
}

export default function Counter() {
  const { list: orders, ready, error } = useOrders({ always: true })
  const muted = useChime(orders, ready)
  const live = orders.filter((o) => o.stage < 3 && !o.cancelled)
  const past = orders.filter((o) => o.stage >= 3 || o.cancelled)
  const today = orders.filter((o) => !o.cancelled && new Date(o.createdAt).toDateString() === new Date().toDateString())
  const waiting = live.filter((o) => o.stage === 0).length

  useEffect(() => {
    const was = document.title
    document.title = waiting ? `(${waiting}) new · Counter` : 'Counter · Jai Home Needs'
    return () => { document.title = was }
  }, [waiting])

  return (
    <div className="counter">
      <header className="counter-top">
        <div>
          <p className="eyebrow">Counter screen</p>
          <h1>Jai Home Needs · orders</h1>
        </div>
        <div className="counter-stats tnum">
          <span><b>{live.length}</b> live</span>
          <span><b>{today.length}</b> today</span>
          <span><b>{inr(today.reduce((s, o) => s + o.totals.grand, 0))}</b> billed today</span>
        </div>
        <a href="/admin" className="back">Admin →</a>
      </header>
      {error && <p className="counter-msg bad" role="alert">{error}</p>}
      {muted && <p className="counter-msg">Tap anywhere to turn on the new-order sound.</p>}

      {ready && live.length === 0 && (
        <div className="counter-empty">
          <p>No orders waiting.</p>
          <p>Keep this page open. New orders show up here within about 15 seconds, with a sound.</p>
        </div>
      )}
      {!ready && !error && <p className="loading">Getting orders…</p>}

      {live.length > 0 && <h2 className="counter-h">To pack and send</h2>}
      <div className="tickets">{live.map((o) => <Ticket key={o.id} o={o} />)}</div>

      {past.length > 0 && <h2 className="counter-h">Done in the last 8 days</h2>}
      <div className="tickets dim">{past.map((o) => <Ticket key={o.id} o={o} />)}</div>

      <p className="counter-foot">{STORE.address} · {STORE.phone} · <button type="button" className="link" onClick={signOut}>Sign out</button></p>
    </div>
  )
}
