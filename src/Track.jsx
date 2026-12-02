import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { STORE, inr } from './data.js'
import { useOrders, useNow, stageOf, stageProgress, STAGES, STEP_MS, clock } from './store.js'

const ROUTE = 'M70 150 C 150 150, 170 70, 260 78 S 400 140, 470 96 S 540 60, 548 62'

function RouteMap({ order, stage, prog }) {
  const pickup = order.mode === 'pickup'
  const dist = pickup ? 0 : stage < 2 ? 0 : stage === 2 ? 8 + prog * 84 : 100
  const path = useRef(null)
  const [pt, setPt] = useState({ x: 70, y: 150 })
  useEffect(() => {
    const el = path.current
    if (!el) return
    const p = el.getPointAtLength((el.getTotalLength() * dist) / 100)
    setPt({ x: p.x, y: p.y })
  }, [dist])
  return (
    <div className="map" aria-label={pickup ? 'Pickup at the store' : `Rider is ${stage >= 3 ? 'at your door' : stage === 2 ? 'on the way' : 'at the store'}`}>
      <svg viewBox="0 0 600 210" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <g stroke="#d9cfbd" strokeWidth="1">
          {[30, 70, 110, 150, 190].map((y) => <line key={y} x1="0" y1={y} x2="600" y2={y + (y % 3) * 4} />)}
          {[60, 140, 220, 300, 380, 460, 540].map((x) => <line key={x} x1={x} y1="0" x2={x + 18} y2="210" />)}
        </g>
        <path d="M-10 190 L 610 20" stroke="#cdbf9f" strokeWidth="26" />
        <path d="M-10 190 L 610 20" stroke="#fbf6ea" strokeWidth="1.5" strokeDasharray="10 10" />
        <text x="410" y="66" transform="rotate(-15 410 66)" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#6b6255" letterSpacing="2">SATHY ROAD</text>
        {!pickup && <path ref={path} d={ROUTE} stroke="#1c1a17" strokeWidth="2.5" fill="none" strokeDasharray="2 6" strokeLinecap="round" />}
        <g transform="translate(70 150)">
          <rect x="-15" y="-15" width="30" height="30" rx="4" fill="#1e4a30" />
          <text y="6" textAnchor="middle" fontFamily="Fraunces, serif" fontWeight="800" fontSize="17" fill="#f2c230">J</text>
        </g>
        <text x="70" y="186" textAnchor="middle" fontFamily="Familjen Grotesk, sans-serif" fontSize="11" fontWeight="600" fill="#1c1a17">Jai Home Needs</text>
        {!pickup && <>
          <g transform="translate(548 62)">
            <path d="M0 -20 C 11 -20 14 -8 0 8 C -14 -8 -11 -20 0 -20 Z" fill="#b3261e" />
            <circle cy="-11" r="4" fill="#fbf6ea" />
          </g>
          <text x="548" y="92" textAnchor="middle" fontFamily="Familjen Grotesk, sans-serif" fontSize="11" fontWeight="600" fill="#1c1a17">{order.area.name}</text>
          {stage >= 1 && <g className="rider" style={{ transform: `translate(${pt.x}px, ${pt.y}px)` }}>
            <rect x={stage >= 3 ? -22 : -34} y="-38" width={stage >= 3 ? 44 : 68} height="22" rx="11" fill="#1c1a17" stroke="#f3ecdf" strokeWidth="3" />
            <text y="-23" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="12" fontWeight="600" fill="#f2c230">{stage >= 3 ? 'Here' : 'Murugan'}</text>
            <circle r="6" fill="#f2c230" stroke="#1c1a17" strokeWidth="2.5" />
          </g>}
        </>}
      </svg>
    </div>
  )
}

export default function Track({ id }) {
  const orders = useOrders()
  const now = useNow(500)
  const order = orders.find((o) => o.id === id)

  if (!order) {
    return (
      <div className="track-page">
        <div className="track-missing">
          <h1>We can’t find order {id} on this device.</h1>
          <p>Call the counter on <a href={`tel:${STORE.tel}`}>{STORE.phone}</a>. They can look it up by your mobile number.</p>
          <a className="cta" href="#/">Back to the shelves</a>
        </div>
      </div>
    )
  }

  const stage = stageOf(order, now)
  const prog = stageProgress(order, now)
  const labels = STAGES[order.mode]
  const done = stage >= 3
  const etaLeft = order.auto ? Math.max(0, Math.ceil(((order.createdAt + 3 * STEP_MS - now) / (3 * STEP_MS)) * order.area.eta)) : null
  const headline = done
    ? (order.mode === 'pickup' ? 'Collected. Thank you!' : 'Delivered. Enjoy!')
    : order.mode === 'pickup'
      ? (stage >= 2 ? 'Your bag is ready at the counter.' : 'We’re packing your bag.')
      : (stage >= 2 ? 'Murugan is on Sathy Road with your bag.' : stage === 1 ? 'Packed. Waiting for the rider.' : 'Your bill is printed.')

  return (
    <div className="track-page">
      <header className="track-top">
        <a href="#/" className="back">← Shelves</a>
        <p className="mini-board"><b>Jai Home Needs</b> <span lang="ta">ஜெய் ஹோம் நீட்ஸ்</span></p>
        <a href={`tel:${STORE.tel}`} className="call">Call counter</a>
      </header>

      <div className="track-grid">
        <section className="track-main">
          <p className="eyebrow tnum">Order {order.id} · placed {clock(order.createdAt)}</p>
          <motion.h1 key={headline} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{headline}</motion.h1>
          {!done && etaLeft !== null && order.when === 'now' && (
            <p className="eta tnum">About <b>{etaLeft} min</b> {order.mode === 'pickup' ? 'until it’s ready' : 'to your gate'}</p>
          )}
          {order.when !== 'now' && <p className="eta">Scheduled for <b>{order.when}</b></p>}

          <RouteMap order={order} stage={stage} prog={prog} />

          <ol className="stages">
            {labels.map((l, i) => (
              <li key={l} className={i < stage ? 'done' : i === stage ? 'now' : ''}>
                <span className="pip" aria-hidden="true">{i < stage || (i === 3 && done) ? '✓' : i + 1}</span>
                <span className="st-l">{l}</span>
                <span className="st-t tnum">{i <= stage ? (order.auto ? clock(order.createdAt + i * STEP_MS) : 'done') : '—'}</span>
              </li>
            ))}
          </ol>
          <p className="demo-note">Demo clock: each step moves on its own every few seconds. The shop can also move it from the <a href="#/counter" target="_blank" rel="noreferrer">counter screen</a>.</p>
        </section>

        <aside className="receipt slim">
          <div className="rc-head">
            <p className="rc-name">JAI HOME NEEDS</p>
            <p>{order.customer.name} · {order.customer.phone}</p>
            {order.mode === 'deliver'
              ? <p>{order.customer.door}, {order.customer.street}, {order.area.name}</p>
              : <p>Pickup at the counter</p>}
          </div>
          <ul className="rc-lines static">
            {order.items.map((it) => (
              <li key={it.id}><div className="ln"><div className="ln-name"><span>{it.name}</span><small>{it.size}</small></div><span className="ln-q tnum">×{it.q}</span><span className="ln-amt tnum">{(it.q * it.price).toLocaleString('en-IN')}</span></div></li>
            ))}
          </ul>
          <div className="rc-total"><span>{order.pay === 'cash' ? 'CASH DUE' : order.pay === 'card' ? 'CARD AT COUNTER' : 'UPI DUE'}</span><span className="tnum">{inr(order.totals.grand)}</span></div>
          {order.totals.saved > 0 && <p className="rc-saved tnum">Saved {inr(order.totals.saved)} on MRP</p>}
          <p className="rc-thanks">** THANK YOU · VISIT AGAIN **</p>
        </aside>
      </div>
    </div>
  )
}
