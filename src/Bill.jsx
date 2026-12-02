import React from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { STORE, inr } from './data.js'
import { CountUp } from './bits.jsx'
import { loadOrders, useCat } from './store.js'

export const FREE_OVER = 299
export const BAG_FEE = 10

export function totals(cart, mode = 'deliver', bag = false, BY_ID = {}) {
  let items = 0, mrp = 0, count = 0
  for (const [id, q] of Object.entries(cart)) {
    const p = BY_ID[id]; if (!p) continue
    items += p.price * q; mrp += p.mrp * q; count += q
  }
  const bigBill = items >= 1500 ? 50 : 0
  const delivery = mode === 'pickup' || items === 0 || items >= FREE_OVER ? 0 : 25
  const bagFee = bag && count ? BAG_FEE : 0
  return { items, mrp, count, saved: mrp - items + bigBill, bigBill, delivery, bagFee, grand: items - bigBill + delivery + bagFee }
}

const Row = ({ l, r, cls = '' }) => (
  <div className={`r ${cls}`}><span>{l}</span><i aria-hidden="true" /><span className="tnum">{r}</span></div>
)

export default function Bill({ cart, setQty, mode, setMode, bag, setBag, area, onCheckout, clear, inSheet }) {
  const { byId: BY_ID } = useCat()
  const t = totals(cart, mode, bag, BY_ID)
  const lines = Object.entries(cart).filter(([id]) => BY_ID[id])
  const billNo = String(loadOrders().length + 42).padStart(4, '0')
  const now = new Date()
  const toFree = FREE_OVER - t.items

  return (
    <section className={`receipt ${inSheet ? 'in-sheet' : ''}`} aria-label="Your bill">
      <div className="rc-head" data-bill-target={inSheet ? undefined : true}>
        <p className="rc-name">JAI HOME NEEDS</p>
        <p>{STORE.address}</p>
        <p>Ph {STORE.phone}</p>
        <div className="rc-meta tnum">
          <span>BILL #{billNo}</span>
          <span>{now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} · {now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</span>
        </div>
      </div>

      <div className="rc-mode" role="radiogroup" aria-label="How do you want it?">
        {[['deliver', `Deliver · ~${area.eta} min`], ['pickup', 'Pick up at counter']].map(([v, l]) => (
          <button type="button" key={v} role="radio" aria-checked={mode === v} className={mode === v ? 'on' : ''} onClick={() => setMode(v)}>{l}</button>
        ))}
      </div>

      {lines.length === 0 ? (
        <div className="rc-empty">
          <p className="big">Nothing billed yet.</p>
          <p>Pick something off the shelves and it will print here, line by line.</p>
        </div>
      ) : (
        <>
          <div className="rc-cols"><span>ITEM</span><span>QTY</span><span>AMT</span></div>
          <ul className="rc-lines">
            <AnimatePresence initial={false}>
              {lines.map(([id, q]) => {
                const p = BY_ID[id]
                return (
                  <motion.li key={id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}>
                    <div className="ln">
                      <div className="ln-name">
                        <span>{p.name}</span>
                        <small>{p.brand} · {p.size} · {inr(p.price)}</small>
                      </div>
                      <div className="ln-q">
                        <button type="button" onClick={() => setQty(id, q - 1)} aria-label={`Remove one ${p.name}`}>−</button>
                        <span className="tnum">{q}</span>
                        <button type="button" onClick={() => setQty(id, q + 1)} disabled={q >= p.stock} aria-label={`Add one ${p.name}`}>+</button>
                      </div>
                      <span className="ln-amt tnum">{(p.price * q).toLocaleString('en-IN')}</span>
                    </div>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>

          <div className="rc-sums">
            <Row l={`Items (${t.count})`} r={inr(t.items)} />
            {t.bigBill > 0 && <Row l="Monthly list offer" r={`−${inr(t.bigBill)}`} cls="minus" />}
            <Row l={mode === 'pickup' ? 'Counter pickup' : 'Delivery'} r={t.delivery ? inr(t.delivery) : 'FREE'} />
            {t.bagFee > 0 && <Row l="Manjapai cloth bag" r={inr(t.bagFee)} />}
          </div>

          {mode === 'deliver' && toFree > 0 && (
            <p className="rc-note">Add <b className="tnum">{inr(toFree)}</b> more for free delivery.</p>
          )}

          <label className="rc-bag">
            <input type="checkbox" checked={bag} onChange={(e) => setBag(e.target.checked)} />
            <span>Pack it in a yellow manjapai cloth bag (+₹{BAG_FEE}). No plastic covers.</span>
          </label>

          <div className="rc-total">
            <span>TO PAY</span>
            <span className="tnum">₹<CountUp value={t.grand} /></span>
          </div>
          {t.saved > 0 && <p className="rc-saved tnum">You saved {inr(t.saved)} on MRP</p>}

          <button type="button" className="cta" onClick={onCheckout}>
            {mode === 'pickup' ? 'Continue to pickup' : 'Continue to address'}
            <span className="tnum">{inr(t.grand)}</span>
          </button>
          <button type="button" className="rc-clear" onClick={clear}>Clear the bill</button>
        </>
      )}
      <p className="rc-thanks">** THANK YOU · VISIT AGAIN **</p>
    </section>
  )
}
