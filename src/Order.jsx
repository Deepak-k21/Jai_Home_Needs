import React, { useMemo } from 'react'
import { STORE, inr } from './data.js'
import { myOrders, proofFor, dayTime } from './store.js'
import { whatsappUrl, isUpi, payLabel } from './order.js'

function toFile(url, id) {
  const raw = atob(url.split(',')[1])
  return new File([Uint8Array.from(raw, (c) => c.charCodeAt(0))], `payment-${id}.jpg`, { type: 'image/jpeg' })
}

export default function Order({ id }) {
  const order = myOrders().find((o) => o.id === id)
  const proof = order && isUpi(order.pay) ? proofFor(id) : null
  const file = useMemo(() => { try { return proof ? toFile(proof, id) : null } catch { return null } }, [proof, id])
  const canShare = !!file && !!navigator.canShare?.({ files: [file] })

  if (!order) {
    return (
      <div className="track-page">
        <div className="track-missing">
          <h1>We can’t find order {id} on this phone.</h1>
          <p>Orders are kept on the phone or computer they were placed from. Call the counter on <a href={`tel:${STORE.tel}`}>{STORE.phone}</a> and they can look it up.</p>
          <a className="cta" href="#/">Back to the shelves</a>
        </div>
      </div>
    )
  }

  const upi = isUpi(order.pay)
  const steps = [
    <li key="send">
      <h2>Press send in WhatsApp</h2>
      <p>Your order is written out in a chat with the shop. They only get it once you press send.</p>
      <a className="cta wa" href={whatsappUrl(order)} target="_blank" rel="noreferrer">Open order in WhatsApp</a>
    </li>,
    upi && <li key="proof">
      <h2>Send your payment screenshot</h2>
      <p>{canShare ? `Share it to the same WhatsApp chat (${STORE.phone}), or attach it there from your gallery.` : 'In the same chat, tap the attach button and choose your payment screenshot.'}</p>
      <div className="send-proof">
        {proof && <img src={proof} alt="Your payment screenshot" />}
        {canShare && <button type="button" className="btn-line" onClick={() => navigator.share({ files: [file], text: `Payment screenshot for order ${id}` }).catch(() => {})}>Share screenshot</button>}
      </div>
    </li>,
    <li key="wait">
      <h2>The shop replies in the chat</h2>
      <p>{upi ? 'They check your payment, then confirm' : 'They confirm'} {order.mode === 'pickup' ? 'when your bag will be ready.' : 'and send your order out.'} To change anything, message or call them.</p>
    </li>,
  ].filter(Boolean)

  return (
    <div className="track-page">
      <header className="track-top">
        <a href="#/" className="back">← Shop</a>
        <p className="mini-board"><b>Jai Home Needs</b> <span lang="ta">{STORE.ta}</span></p>
        <a href={`tel:${STORE.tel}`} className="call">Call shop</a>
      </header>

      <div className="track-grid">
        <section className="track-main">
          <p className="eyebrow tnum">Order {order.id} · {dayTime(order.createdAt)}</p>
          <h1>{upi ? 'Two messages to finish your order' : 'One message to finish your order'}</h1>
          <p className="eta">
            {order.when !== 'now' ? <>For <b>{order.when}</b></> : order.mode === 'pickup' ? 'Pick up at the counter' : <>Delivery to <b>{order.area.name}</b> usually takes about {order.area.eta} min once confirmed</>}
          </p>
          <ol className="send-steps">{steps}</ol>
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
          <p className="rc-pay">{payLabel(order.pay, order.mode)}{upi ? ' · shop will check' : ''}</p>
          {order.totals.saved > 0 && <p className="rc-saved tnum">Saved {inr(order.totals.saved)}</p>}
        </aside>
      </div>
    </div>
  )
}
