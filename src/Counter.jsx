// Counter screen for shop staff. Orders arrive by opening the link in a customer's WhatsApp message.
import React, { useEffect, useRef, useState } from 'react'
import { inr, STORE } from './data.js'
import { useOrders, updateOrder, addShopOrder, cancelOrder, useCat, STAGES, dayTime } from './store.js'
import { readShopLink, replyUrl, isUpi, payLabel } from './order.js'

const NEXT = {
  deliver: ['Mark packed', 'Hand to rider', 'Mark delivered'],
  pickup: ['Start packing', 'Mark ready', 'Mark collected'],
}

function Ticket({ o }) {
  const s = o.stage
  const upi = isUpi(o.pay)
  const differs = o.unknown > 0 || o.claimed !== o.totals.grand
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
      {differs && <p className="t-flag">Check the total: the customer saw {inr(o.claimed)}, prices here give {inr(o.totals.grand)}.{o.unknown > 0 ? ` ${o.unknown} item(s) are not in this catalog; see the message.` : ''}</p>}
      {o.bag && <p className="t-flag">Pack in manjapai cloth bag</p>}
      {o.customer.note && <p className="t-flag">Note: {o.customer.note}</p>}
      <footer>
        <span className="tnum">{inr(o.totals.grand)} · {payLabel(o.pay, o.mode)}</span>
        <span className="t-time tnum">{dayTime(o.createdAt)}</span>
      </footer>
      {o.when !== 'now' && <p className="t-who">For {o.when}</p>}
      {upi && (
        <label className={`t-paid ${o.paid ? 'ok' : ''}`}>
          <input type="checkbox" checked={!!o.paid} onChange={(e) => updateOrder(o.id, { paid: e.target.checked })} />
          <span>{o.paid ? 'Payment received' : 'Tick once the money shows in your bank or UPI app'}</span>
        </label>
      )}
      <div className="t-stage">
        <span>{STAGES[o.mode][s]}</span>
        {s < 3 && <button type="button" disabled={upi && !o.paid} onClick={() => updateOrder(o.id, { stage: s + 1 })}>{NEXT[o.mode][s]}</button>}
      </div>
      <div className="t-more">
        <a className="link" href={replyUrl(o)} target="_blank" rel="noreferrer">Tell customer on WhatsApp</a>
        {s < 3 && <button type="button" className="link" onClick={() => { if (confirm(`Cancel ${o.id}? Its items go back into stock.`)) cancelOrder(o.id) }}>Cancel</button>}
      </div>
    </article>
  )
}

export default function Counter({ code }) {
  const orders = useOrders()
  const { byId } = useCat()
  const [msg, setMsg] = useState('')
  const handled = useRef('')

  useEffect(() => {
    if (!code) { handled.current = ''; return }
    if (handled.current === code) return
    handled.current = code
    const o = readShopLink(code, byId)
    const r = o && addShopOrder(o)
    setMsg(!o ? 'That order link is broken or incomplete. Use the details in the WhatsApp message instead.'
      : r === 'known' ? `${o.id} is already on this screen.`
        : r === 'full' ? 'This browser is out of space. Clear old orders in the admin page, then open the link again.'
          : `${o.id} added.`)
    window.location.replace('#/counter')
  }, [code, byId])

  const live = orders.filter((o) => o.stage < 3)
  const past = orders.filter((o) => o.stage >= 3)
  const today = orders.filter((o) => new Date(o.createdAt).toDateString() === new Date().toDateString())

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
        <a href="#/admin" className="back">Admin →</a>
      </header>
      {msg && <p className="counter-msg" role="status">{msg}</p>}

      {orders.length === 0 && (
        <div className="counter-empty">
          <p>No orders on this device yet.</p>
          <p>Each WhatsApp order ends with a link. Open it on this device and the order appears here. Always use the same phone or computer, and the same browser.</p>
        </div>
      )}

      {live.length > 0 && <h2 className="counter-h">To pack and send</h2>}
      <div className="tickets">{live.map((o) => <Ticket key={o.id} o={o} />)}</div>

      {past.length > 0 && <h2 className="counter-h">Done</h2>}
      <div className="tickets dim">{past.map((o) => <Ticket key={o.id} o={o} />)}</div>

      <p className="counter-foot">{STORE.address} · {STORE.phone}</p>
    </div>
  )
}
