import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { AREAS, STORE, inr } from './data.js'
import { totals } from './Bill.jsx'
import { addOrder, useCat } from './store.js'

function slots(eta) {
  const out = []
  const d = new Date(Date.now() + (eta + 30) * 60000)
  d.setMinutes(d.getMinutes() < 30 ? 30 : 60, 0, 0)
  while (d.getHours() < STORE.closes && out.length < 8) {
    const e = new Date(d.getTime() + 30 * 60000)
    const f = (x) => x.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
    out.push(`${f(d)} – ${f(e)}`)
    d.setMinutes(d.getMinutes() + 30)
  }
  return out
}

export default function Checkout({ cart, mode, setMode, bag, area, setArea, onClose, clear }) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem('jhn.me')) || {} } catch { return {} } })()
  const [f, setF] = useState({ name: saved.name || '', phone: saved.phone || '', door: saved.door || '', street: saved.street || '', landmark: saved.landmark || '', note: '' })
  const [when, setWhen] = useState('now')
  const [pay, setPay] = useState('upi')
  const [tried, setTried] = useState(false)
  const first = useRef(null)
  const a = AREAS.find((x) => x.id === area)
  const { byId: BY_ID } = useCat()
  const t = totals(cart, mode, bag, BY_ID)
  const later = useMemo(() => slots(a.eta), [a.eta])

  useEffect(() => {
    first.current?.focus()
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])

  const err = {
    name: !f.name.trim() && 'Tell us who the order is for',
    phone: !/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, '').slice(-10)) && 'Enter a 10-digit mobile number',
    door: mode === 'deliver' && !f.door.trim() && 'Add a door number',
    street: mode === 'deliver' && !f.street.trim() && 'Add your street',
  }
  const ok = !Object.values(err).some(Boolean)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  const place = (e) => {
    e.preventDefault()
    setTried(true)
    if (!ok) return
    try { localStorage.setItem('jhn.me', JSON.stringify({ name: f.name, phone: f.phone, door: f.door, street: f.street, landmark: f.landmark })) } catch { /* */ }
    const id = 'JHN' + String(Math.floor(1000 + Math.random() * 9000))
    addOrder({
      id, createdAt: Date.now(), auto: true, stage: 0, mode, pay, when: when === 'now' ? 'now' : when,
      area: a, customer: { ...f, phone: f.phone.replace(/\D/g, '').slice(-10) },
      items: Object.entries(cart).map(([pid, q]) => { const p = BY_ID[pid]; return { id: pid, q, name: p.name, brand: p.brand, size: p.size, price: p.price, mrp: p.mrp, aisle: p.aisle } }),
      totals: t, bag,
    })
    clear()
    onClose()
    window.location.hash = `/track/${id}`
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
        className="modal" role="dialog" aria-modal="true" aria-labelledby="co-title" onSubmit={place} noValidate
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
          <div className="pills">
            <button type="button" className={when === 'now' ? 'on' : ''} onClick={() => setWhen('now')}>
              {mode === 'pickup' ? 'Ready in ~10 min' : `Now · ~${a.eta} min`}
            </button>
            {later.map((s) => (
              <button type="button" key={s} className={when === s ? 'on' : ''} onClick={() => setWhen(s)}>{s}</button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Pay</legend>
          <div className="pills">
            {[['upi', mode === 'pickup' ? 'UPI at counter' : 'UPI on delivery'], ['cash', 'Cash'], ...(mode === 'pickup' ? [['card', 'Card at counter']] : [])].map(([v, l]) => (
              <button type="button" key={v} className={pay === v ? 'on' : ''} onClick={() => setPay(v)}>{l}</button>
            ))}
          </div>
        </fieldset>

        <label className="fld">
          <span>Note for the counter (optional)</span>
          <input value={f.note} onChange={set('note')} placeholder="E.g. Ring the bell twice, or swap with a smaller size" />
        </label>

        <div className="modal-foot">
          <div className="tnum">
            <span className="muted">{t.count} items · {mode === 'pickup' ? 'pickup' : t.delivery ? `delivery ${inr(t.delivery)}` : 'free delivery'}</span>
            <b>{inr(t.grand)}</b>
          </div>
          <button type="submit" className="cta">Place order</button>
        </div>
      </motion.form>
    </motion.div>
  )
}
