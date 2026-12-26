// What a customer sees after ordering: where the order is, updated by the shop.
import React, { useEffect, useState } from 'react'
import { STORE, inr, isUpi, payLabel } from './data.js'
import { call, dayTime, keepMyOrder, myOrders } from './store.js'

const STEPS = {
  deliver: ['Order received', 'Packed', 'On the way', 'Delivered'],
  pickup: ['Order received', 'Packing', 'Ready at the counter', 'Picked up'],
}
const HEAD = {
  deliver: ['Order placed. Thank you!', 'Your order is packed', 'Your order is on the way', 'Delivered. Thank you!'],
  pickup: ['Order placed. Thank you!', 'We’re packing your order', 'Ready. Come and collect it', 'Picked up. Thank you!'],
}

export default function Order({ id }) {
  const [order, setOrder] = useState(() => myOrders().find((o) => o.id === id))
  const [offline, setOffline] = useState(false)
  const key = order?.key
  const over = !order || order.stage >= 3 || order.cancelled

  useEffect(() => {
    if (!key || over) return
    const check = async () => {
      if (document.hidden) return
      try { const r = await call('order', { query: `&key=${key}` }); keepMyOrder(r.order); setOrder(r.order); setOffline(false) } catch (e) { setOffline(!!e.offline) }
    }
    check()
    const t = setInterval(check, 20000)
    document.addEventListener('visibilitychange', check)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check) }
  }, [key, over])

  if (!order) {
    return (
      <div className="track-page">
        <div className="track-missing">
          <h1>We can’t find that order on this phone.</h1>
          <p>Open it on the phone or computer you ordered from, or call the shop on <a href={`tel:${STORE.tel}`}>{STORE.phone}</a>.</p>
          <a className="cta" href="/">Back to the shop</a>
        </div>
      </div>
    )
  }

  const s = order.stage
  const checking = isUpi(order.pay) && !order.paid && !order.cancelled
  return (
    <div className="track-page">
      <header className="track-top">
        <a href="/" className="back">← Shop</a>
        <p className="mini-board"><b>Jai Home Needs</b> <span lang="ta">{STORE.ta}</span></p>
        <a href={`tel:${STORE.tel}`} className="call">Call shop</a>
      </header>

      <div className="track-grid">
        <section className="track-main">
          <p className="eyebrow tnum">Order {order.id} · {dayTime(order.createdAt)}</p>
          <h1 aria-live="polite">{order.cancelled ? 'This order was cancelled' : HEAD[order.mode][s]}</h1>
          {order.cancelled
            ? <p className="eta">Call the shop on <a href={`tel:${STORE.tel}`}>{STORE.phone}</a> if you have a question{isUpi(order.pay) ? ' or need your money back' : ''}.</p>
            : (
              <>
                <p className="eta">
                  {checking ? 'The shop is checking your payment, then they’ll pack your order.'
                    : s >= 3 ? 'See you again soon.'
                      : order.when !== 'now' ? <>For <b>{order.when}</b></>
                        : order.mode === 'pickup' ? <>Collect from {STORE.address}</>
                          : <>To <b>{order.area.name}</b>, usually about {order.area.eta} min</>}
                </p>
                <ol className="stages">
                  {STEPS[order.mode].map((l, i) => (
                    <li key={l} className={i < s || s >= 3 ? 'done' : i === s ? 'now' : ''} aria-current={i === s ? 'step' : undefined}>
                      <span className="pip" aria-hidden="true">{i < s || s >= 3 ? '✓' : i + 1}</span>
                      <span className="st-l">{l}</span>
                    </li>
                  ))}
                </ol>
                {s < 3 && <p className="muted">{offline ? 'No internet right now. This page updates when you’re back online.' : 'This page updates by itself. You can close it and come back from “Your last order” in the shop.'}</p>}
              </>
            )}
        </section>

        <aside className="receipt slim">
          <div className="rc-head">
            <p className="rc-name">JAI HOME NEEDS</p>
            <p>{order.customer.name} · {order.customer.phone}</p>
            {order.mode === 'deliver'
              ? <p>{order.customer.door}, {order.customer.street}, {order.area.name}</p>
              : <p>Pick up: {STORE.address}</p>}
          </div>
          <ul className="rc-lines static">
            {order.items.map((it) => (
              <li key={it.id}><div className="ln"><div className="ln-name"><span>{it.name}</span><small>{it.size}</small></div><span className="ln-q tnum">×{it.q}</span><span className="ln-amt tnum">{(it.q * it.price).toLocaleString('en-IN')}</span></div></li>
            ))}
          </ul>
          <div className="rc-total"><span>TOTAL</span><span className="tnum">{inr(order.totals.grand)}</span></div>
          <p className="rc-pay">{payLabel(order.pay, order.mode)}{isUpi(order.pay) ? (order.paid ? ' · payment received' : ' · being checked') : ''}</p>
          {order.totals.saved > 0 && <p className="rc-saved tnum">Saved {inr(order.totals.saved)}</p>}
        </aside>
      </div>
    </div>
  )
}
