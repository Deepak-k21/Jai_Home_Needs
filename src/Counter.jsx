import React from 'react'
import { inr, STORE } from './data.js'
import { useOrders, useNow, stageOf, updateOrder, saveOrders, STAGES, clock } from './store.js'

const NEXT = {
  deliver: ['Mark packed', 'Hand to rider', 'Mark delivered'],
  pickup: ['Mark packing', 'Mark ready', 'Mark collected'],
}

export default function Counter() {
  const orders = useOrders()
  const now = useNow(1000)
  const live = orders.filter((o) => stageOf(o, now) < 3)
  const past = orders.filter((o) => stageOf(o, now) >= 3)
  const today = orders.reduce((s, o) => s + o.totals.grand, 0)

  const Ticket = ({ o }) => {
    const s = stageOf(o, now)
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
          <span className="tnum">{inr(o.totals.grand)} · {o.pay.toUpperCase()}</span>
          <span className="t-time tnum">{clock(o.createdAt)}{o.when !== 'now' ? ` · for ${o.when}` : ''}</span>
        </footer>
        <div className="t-stage">
          <span>{STAGES[o.mode][s]}</span>
          {s < 3 && <button type="button" onClick={() => updateOrder(o.id, { auto: false, stage: s + 1 })}>{NEXT[o.mode][s]}</button>}
        </div>
      </article>
    )
  }

  return (
    <div className="counter">
      <header className="counter-top">
        <div>
          <p className="eyebrow">Counter screen</p>
          <h1>Jai Home Needs · orders</h1>
        </div>
        <div className="counter-stats tnum">
          <span><b>{live.length}</b> live</span>
          <span><b>{orders.length}</b> today</span>
          <span><b>{inr(today)}</b> billed</span>
        </div>
        <a href="#/" className="back">← Customer view</a>
      </header>

      {orders.length === 0 && (
        <div className="counter-empty">
          <p>No orders yet.</p>
          <p>Place one from the <a href="#/">customer view</a> in another tab. It shows up here straight away.</p>
        </div>
      )}

      {live.length > 0 && <h2 className="counter-h">To pack and send</h2>}
      <div className="tickets">{live.map((o) => <Ticket key={o.id} o={o} />)}</div>

      {past.length > 0 && <h2 className="counter-h">Done</h2>}
      <div className="tickets dim">{past.map((o) => <Ticket key={o.id} o={o} />)}</div>

      {orders.length > 0 && (
        <button type="button" className="rc-clear" onClick={() => { if (confirm('Clear all demo orders on this device?')) saveOrders([]) }}>
          Clear demo orders
        </button>
      )}
      <p className="counter-foot">{STORE.address} · {STORE.phone}</p>
    </div>
  )
}
