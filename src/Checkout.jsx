import React, { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { motion } from 'motion/react'
import { AREAS, STORE, inr, isUpi, openNow, payLabel } from './data.js'
import { totals } from './totals.js'
import { go } from './nav.js'
import Pay, { UPI_WAYS } from './Pay.jsx'
import { call, keepMyOrder, keyForNextOrder, refreshCatalog, useCat, useKept } from './store.js'

const HALF = 30 * 60000
/** half-hour slots inside opening hours: the rest of today, or tomorrow once today is over */
function slots(eta, now = new Date()) {
  const at = (day, h) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, h).getTime()
  const f = (x) => new Date(x).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  const from = (day) => {
    const out = []
    let t = Math.max(Math.ceil((now.getTime() + eta * 60000 + HALF) / HALF) * HALF, at(day, STORE.opens) + HALF)
    for (; t < at(day, STORE.closes) && out.length < 8; t += HALF) out.push(`${day ? 'Tomorrow ' : ''}${f(t)} – ${f(t + HALF)}`)
    return out
  }
  const today = from(0)
  return today.length ? today : from(1)
}

export default function Checkout({ cart, mode, setMode, bag, area, setArea, onClose, clear }) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem('jhn.me')) || {} } catch { return {} } })()
  const [f, setF] = useKept('jhn.form', { name: saved.name || '', phone: saved.phone || '', door: saved.door || '', street: saved.street || '', landmark: saved.landmark || '', note: '' })
  const [whenPick, setWhen] = useKept('jhn.when', 'now')
  const [payPick, setPay] = useKept('jhn.pay', UPI_WAYS[0] || 'cash')
  const [proof, setProof] = useState(null) // { url, amount } of the payment screenshot
  const [tries, setTries] = useState(0)
  const tried = tries > 0
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const form = useRef(null)
  const first = useRef(null)
  const a = AREAS.find((x) => x.id === area) || AREAS[0]
  const { byId: BY_ID, open: taking } = useCat()
  const t = totals(cart, mode, bag, BY_ID)
  const later = slots(a.eta)
  const open = openNow()
  const when = later.includes(whenPick) ? whenPick : open ? 'now' : later[0]
  const pays = [...UPI_WAYS, 'cash', ...(mode === 'pickup' ? ['card'] : [])]
  const pay = pays.includes(payPick) ? payPick : 'cash'

  useEffect(() => {
    if (window.matchMedia('(hover: hover)').matches) first.current?.focus() // on phones this would pop the keyboard over the form
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])

  // after a failed try, bring the first problem into view
  useEffect(() => { if (tries) form.current?.querySelector('.bad')?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [tries])

  const err = {
    name: !f.name.trim() && 'Tell us who the order is for',
    phone: !/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, '').slice(-10)) && 'Enter a 10-digit mobile number',
    door: mode === 'deliver' && !f.door.trim() && 'Add a door number',
    street: mode === 'deliver' && !f.street.trim() && 'Add your street',
    proof: isUpi(pay) && ((!proof && 'Add the payment screenshot to place this order')
      || (proof.amount !== t.grand && `The total was ${inr(proof.amount)} when you added this and is now ${inr(t.grand)}. Settle the difference with the shop, then add the screenshot again.`)),
  }
  const ok = !Object.values(err).some(Boolean)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  const place = async (e) => {
    e.preventDefault()
    setTries((n) => n + 1)
    if (!ok || !t.count || busy) return
    try { localStorage.setItem('jhn.me', JSON.stringify({ name: f.name, phone: f.phone, door: f.door, street: f.street, landmark: f.landmark })) } catch { /* */ }
    setBusy(true); setFailed('')
    try {
      const { order } = await call('order', { body: { key: keyForNextOrder(), mode, pay, when, area, bag, customer: f, cart, expected: t.grand, proof: isUpi(pay) ? proof.url : null } })
      keepMyOrder(order)
      flushSync(() => { setF((s) => ({ ...s, note: '' })); setWhen('now') }) // saved before this screen closes
      go(`/order/${order.id}`, { replace: true })
      clear()
      refreshCatalog()
    } catch (x) {
      setFailed(x.message)
      if (x.code === 'changed') refreshCatalog()
    }
    setBusy(false)
  }

  const Field = ({ k, label, ...rest }) => (
    <label className={`fld ${tried && err[k] ? 'bad' : ''}`}>
      <span>{label}</span>
      <input value={f[k]} onChange={set(k)} aria-invalid={tried && !!err[k]} {...rest} />
      {tried && err[k] && <em>{err[k]}</em>}
    </label>
  )

  return (
    <motion.div className="modal-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.form
        className="modal" ref={form} role="dialog" aria-modal="true" aria-labelledby="co-title" onSubmit={place} noValidate
        initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">Step 2 of 2</p>
            <h2 id="co-title">{mode === 'pickup' ? 'Pick up at the counter' : 'Where should we bring it?'}</h2>
          </div>
          <button type="button" className="x" onClick={onClose} aria-label="Close and go back to the bill">×</button>
        </div>

        <div className="seg" role="radiogroup" aria-label="Delivery or pickup">
          {[['deliver', 'Deliver to my home'], ['pickup', 'I’ll pick it up']].map(([v, l]) => (
            <button type="button" role="radio" aria-checked={mode === v} key={v} className={mode === v ? 'on' : ''} onClick={() => setMode(v)}>{l}</button>
          ))}
        </div>

        <fieldset>
          <legend>You</legend>
          <div className="two">
            {Field({ k: 'name', label: 'Name', autoComplete: 'name', ref: first })}
            {Field({ k: 'phone', label: 'Mobile', inputMode: 'tel', autoComplete: 'tel', placeholder: '98xxxxxxxx' })}
          </div>
        </fieldset>

        {mode === 'deliver' ? (
          <fieldset>
            <legend>Address</legend>
            <div className="two">
              {Field({ k: 'door', label: 'Door no. / flat', autoComplete: 'address-line1' })}
              {Field({ k: 'street', label: 'Street', autoComplete: 'address-line2' })}
            </div>
            <div className="two">
              <label className="fld">
                <span>Area</span>
                <select value={area} onChange={(e) => setArea(e.target.value)}>
                  {AREAS.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.km} km</option>)}
                </select>
              </label>
              {Field({ k: 'landmark', label: 'Landmark (optional)', placeholder: 'Near the temple arch' })}
            </div>
          </fieldset>
        ) : (
          <div className="pickup-card">
            <p className="eyebrow">Collect from</p>
            <p><b>Jai Home Needs</b>, {STORE.address}</p>
            <p>Your bag waits at the billing counter with your order number on it.</p>
          </div>
        )}

        <fieldset>
          <legend>When</legend>
          {!open && <p className="muted">The shop is closed now, so pick a time below.</p>}
          <div className="pills">
            {open && <button type="button" aria-pressed={when === 'now'} className={when === 'now' ? 'on' : ''} onClick={() => setWhen('now')}>
              {mode === 'pickup' ? 'As soon as it’s packed' : `Now · ~${a.eta} min`}
            </button>}
            {later.map((s) => (
              <button type="button" key={s} aria-pressed={when === s} className={when === s ? 'on' : ''} onClick={() => setWhen(s)}>{s}</button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Pay</legend>
          <div className="pills">
            {pays.map((v) => (
              <button type="button" key={v} aria-pressed={pay === v} className={pay === v ? 'on' : ''} onClick={() => setPay(v)}>{payLabel(v, mode)}</button>
            ))}
          </div>
          {isUpi(pay)
            ? <Pay pay={pay} amount={t.grand} proof={proof} setProof={setProof} error={tried ? err.proof : ''} />
            : <p className="muted">{mode === 'pickup' ? 'Pay when you collect your bag.' : `Keep ${inr(t.grand)} ready for the delivery person.`}</p>}
        </fieldset>

        <label className="fld">
          <span>Note for the counter (optional)</span>
          <input value={f.note} onChange={set('note')} placeholder="E.g. Ring the bell twice, or swap with a smaller size" />
        </label>

        <p className="muted co-note">The shop uses your name, number and address only for this order. To change or cancel it, call <a href={`tel:${STORE.tel}`}>{STORE.phone}</a>.</p>

        <div className="modal-foot">
          <div className="tnum">
            <span className="muted">{t.count} {t.count === 1 ? 'item' : 'items'} · {mode === 'pickup' ? 'pickup' : t.delivery ? `delivery ${inr(t.delivery)}` : 'free delivery'}</span>
            <b>{inr(t.grand)}</b>
          </div>
          <button type="submit" className="cta" disabled={busy || !taking}>{busy ? 'Placing order…' : 'Place order'}</button>
          {(failed || !taking) && <p className="foot-note bad-note" role="alert">{failed || `The shop is not taking online orders right now. Please call ${STORE.phone}.`}</p>}
        </div>
      </motion.form>
    </motion.div>
  )
}
