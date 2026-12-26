import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { AISLES, STORE, RULES, AREAS, DEALS, inr, openNow, hour12 } from './data.js'
import { useCat, refreshCatalog, useKept, useNow, myOrders, LOW_STOCK } from './store.js'
import { mix } from './Pack.jsx'
import Art, { photoKind } from './Art.jsx'
import Bill from './Bill.jsx'
import { totals } from './totals.js'
import Checkout from './Checkout.jsx'
import { UPI_WAYS } from './Pay.jsx'
import { go } from './nav.js'
import { RotatingText, ClickSpark, ScrollVelocity, Stack, CountUp } from './bits.jsx'

function Signboard({ area, setArea }) {
  const open = openNow(new Date(useNow(30000)))
  return (
    <header className="board">
      <div className="board-inner">
        <span className="screw s1" /><span className="screw s2" /><span className="screw s3" /><span className="screw s4" />
        <div className="board-name">
          <p className="board-ta" lang="ta">{STORE.ta}</p>
          <h1>Jai Home Needs</h1>
          <p className="board-sub">Department store · {STORE.address}</p>
        </div>
        <div className="board-side">
          <div className={`hours ${open ? 'is-open' : ''}`}>
            <span className="dot" aria-hidden="true" />
            {open ? `Open now · closes ${hour12(STORE.closes)}` : `Closed now · opens ${hour12(STORE.opens)}`}
          </div>
          <label className="area">
            <span>Delivering to</span>
            <select value={area} onChange={(e) => setArea(e.target.value)}>
              {AREAS.map((a) => <option key={a.id} value={a.id}>{a.name} · ~{a.eta} min</option>)}
            </select>
          </label>
          <a className="google" href="https://maps.app.goo.gl/mrxcdhthoHgfzViU7" target="_blank" rel="noreferrer">
            <b>{STORE.rating}</b> on Google · {STORE.reviews} reviews
          </a>
        </div>
      </div>
    </header>
  )
}

function Ticker() {
  const bits = [`Free delivery on bills of ₹${RULES.freeOver} or more`, `₹${RULES.bigBillOff} off bills of ₹${RULES.bigBillOver.toLocaleString('en-IN')} or more`, UPI_WAYS.length ? 'Pay by UPI or cash on delivery' : 'Pay cash on delivery', 'Follow your order live', 'Or pick it up at the counter']
  return (
    <ScrollVelocity baseVelocity={-36} className="ticker">
      {bits.map((b) => <span key={b} className="tick">{b}<i aria-hidden="true">✱</i></span>)}
    </ScrollVelocity>
  )
}

function AddControl({ p, qty, add, setQty }) {
  const btn = useRef(null)
  if (p.stock <= 0) return <div className="add-slot"><button type="button" className="add sold" disabled>Sold out</button></div>
  return (
    <div className="add-slot">
      <AnimatePresence initial={false} mode="popLayout">
        {qty ? (
          <motion.div key="step" className="stepper" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.16 }}>
            <button type="button" onClick={() => setQty(p.id, qty - 1)} aria-label={`Remove one ${p.name}`}>−</button>
            <span className="tnum" aria-live="polite">{qty}</span>
            <button type="button" ref={btn} onClick={() => add(p.id, btn.current)} disabled={qty >= p.stock} aria-label={`Add one more ${p.name}`}>+</button>
          </motion.div>
        ) : (
          <motion.div key="add" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.16 }}>
            <ClickSpark color="#dda15e">
              <button type="button" ref={btn} className="add" onClick={() => add(p.id, btn.current)} aria-label={`Add ${p.name} to bill`}>
                Add <span aria-hidden="true">+</span>
              </button>
            </ClickSpark>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Item({ p, qty, add, setQty }) {
  const off = p.mrp - p.price
  return (
    <article className={`item ${qty ? 'in-bill' : ''} ${p.stock <= 0 ? 'is-out' : ''}`}>
      <div className={`shelf ${photoKind(p) ? `ph-${photoKind(p)}` : ''}`} style={{ '--tint': mix(p.color, '#f3f2ef', 0.86) }}>
        {p.tag && <span className="flag">{p.tag}</span>}
        <Art p={p} className="pack" />
        <div className="shelf-edge" />
        <div className="sticker">
          <span className="tnum">{inr(p.price)}</span>
          {off > 0 && <s className="tnum">{inr(p.mrp)}</s>}
        </div>
      </div>
      <div className="item-body">
        <p className="brand">{p.brand}</p>
        <h3>{p.name}</h3>
        <p className="size">{p.size}{off > 0 && <span className="save"> · save {inr(off)}</span>}</p>
        <p className={`stock ${p.stock <= 0 ? 'out' : p.stock <= LOW_STOCK ? 'low' : ''}`}>
          {p.stock <= 0 ? 'Out of stock. Back soon' : p.stock <= LOW_STOCK ? `Only ${p.stock} left` : `${p.stock} on the shelf`}
        </p>
        <AddControl p={p} qty={qty} add={add} setQty={setQty} />
      </div>
    </article>
  )
}

function Deals({ jump }) {
  return (
    <Stack
      items={DEALS}
      render={(d, top, send) => (
        <div className="deal" style={{ background: d.color, color: d.ink }}>
          <p className="deal-k">{d.kicker}</p>
          <p className="deal-t">{d.title}</p>
          <p className="deal-n">{d.note}</p>
          {top && (
            <div className="deal-actions">
              <button type="button" onClick={() => jump(d.aisle)} style={{ color: d.color, background: d.ink }}>Go to aisle</button>
              <button type="button" className="ghost" onClick={send} style={{ color: d.ink, borderColor: d.ink }}>Next offer</button>
            </div>
          )}
        </div>
      )}
    />
  )
}

export default function Shop({ route, cart, add, setQty, clear }) {
  const { list, byId, ready, open: taking, error } = useCat()
  const PRODUCTS = useMemo(() => list.filter((p) => p.active), [list])
  const [q, setQ] = useState('')
  const [active, setActive] = useState(AISLES[0].id)
  const [area, setArea] = useState(() => { try { return localStorage.getItem('jhn.area') || 'kurumbapalayam' } catch { return 'kurumbapalayam' } })
  const [mode, setMode] = useKept('jhn.mode', 'deliver')
  const [bag, setBag] = useKept('jhn.bag', false)
  const [last] = useState(() => myOrders()[0])
  const chips = useRef(null)

  useEffect(() => { try { localStorage.setItem('jhn.area', area) } catch { /* */ } }, [area])

  const query = q.trim().toLowerCase()
  const groups = useMemo(() => AISLES.map((a) => ({
    ...a,
    items: PRODUCTS.filter((p) => p.aisle === a.id && (!query ||
      [p.name, p.brand, p.ta, a.name, a.ta].some((s) => s.toLowerCase().includes(query)))),
  })).filter((g) => g.items.length), [query, PRODUCTS])
  const hits = groups.reduce((n, g) => n + g.items.length, 0)

  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => e.isIntersecting && setActive(e.target.dataset.aisle))
    }, { rootMargin: '-35% 0px -60% 0px' })
    document.querySelectorAll('[data-aisle]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [groups])

  useEffect(() => {
    const el = chips.current?.querySelector(`[data-chip="${active}"]`)
    el?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [active])

  const jump = (id) => {
    setQ('')
    requestAnimationFrame(() => document.getElementById(`aisle-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const t = totals(cart, mode, bag, byId)
  const areaObj = AREAS.find((a) => a.id === area) || AREAS[0]
  // the bill and checkout are addresses, so the phone's back button closes them instead of leaving the shop
  const sheet = route === '/bill'
  const checkout = route === '/checkout' && t.count > 0
  const close = useCallback(() => go('/', { replace: true }), [])
  const billProps = { cart, setQty, mode, setMode, bag, setBag, area: areaObj, onCheckout: () => go('/checkout', { replace: sheet }), clear }

  useEffect(() => {
    document.body.style.overflow = sheet || checkout ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [sheet, checkout])

  return (
    <div className="shop">
      <Signboard area={area} setArea={setArea} />
      <Ticker />
      {last && <p className="last-order"><a href={`/order/${last.id}`}>Your last order: {last.id}, {inr(last.totals.grand)} →</a></p>}

      <div className="toolbar">
        <div className="search">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the shelves — sambar, cooker, பால்…" aria-label="Search products" />
          {q && <span className="hits tnum">{hits} found</span>}
        </div>
        <nav className="chips" ref={chips} aria-label="Aisles">
          {AISLES.map((a) => (
            <button type="button" key={a.id} data-chip={a.id} className={active === a.id ? 'on' : ''} onClick={() => jump(a.id)}>
              <span className="tnum">{a.no}</span> {a.name}
            </button>
          ))}
        </nav>
      </div>

      <div className="layout">
        <aside className="directory" aria-label="Store directory">
          <p className="dir-head">Store directory</p>
          <ol>
            {AISLES.map((a) => (
              <li key={a.id}>
                <button type="button" className={active === a.id ? 'on' : ''} onClick={() => jump(a.id)}>
                  <span className="no tnum">{a.no}</span>
                  <span className="nm">{a.name}<small lang="ta">{a.ta}</small></span>
                  <span className="ct tnum">{PRODUCTS.filter((p) => p.aisle === a.id).length}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="dir-foot">
            <p>Call the counter</p>
            <a href={`tel:${STORE.tel}`} className="tnum">{STORE.phone}</a>
          </div>
        </aside>

        <main className="aisles">
          {!query && (
            <section className="intro">
              <div className="intro-copy">
                <p className="eyebrow">Order from the shop, not a warehouse</p>
                <h2>
                  Today at the counter:<br />
                  <RotatingText words={['Aavin milk', 'Ponni rice', 'Sakthi masala', 'Prestige cookers', "Narasu's coffee", 'kolam stencils']} className="hl" />
                </h2>
                <p className="lede">
                  The same shelves you walk through on Sathy Road, packed by the same staff and
                  brought to your gate in about <b className="tnum">{areaObj.eta} minutes</b>. Or order now and pick it up at the counter.
                </p>
              </div>
              <div className="intro-deals">
                <Deals jump={jump} />
                <p className="hint">Swipe the card to see the next offer</p>
              </div>
            </section>
          )}

          {!ready && <p className="loading">{error || 'Opening the shop…'}{error && <> <button type="button" className="link" onClick={() => refreshCatalog()}>Try again</button></>}</p>}
          {ready && !taking && <p className="counter-msg">We’re not taking online orders right now. To order, call <a href={`tel:${STORE.tel}`}>{STORE.phone}</a>.</p>}
          {ready && groups.length === 0 && (
            <div className="empty">
              <p>Nothing on the shelves matches “{q}”.</p>
              <p>Call the counter on <a href={`tel:${STORE.tel}`}>{STORE.phone}</a>. If it’s in the store room, they’ll add it to your bill.</p>
              <button type="button" onClick={() => setQ('')}>Clear search</button>
            </div>
          )}

          {groups.map((g) => (
            <section key={g.id} id={`aisle-${g.id}`} data-aisle={g.id} className="aisle">
              <header className="aisle-head">
                <span className="aisle-no tnum" aria-hidden="true">{g.no}</span>
                <div>
                  <p className="eyebrow">Aisle {g.no}</p>
                  <h2>{g.name}</h2>
                  <p className="ta" lang="ta">{g.ta}</p>
                </div>
              </header>
              <div className="grid">
                {g.items.map((p) => <Item key={p.id} p={p} qty={cart[p.id] || 0} add={add} setQty={setQty} />)}
              </div>
            </section>
          ))}

          <footer className="foot">
            <div>
              <p className="foot-name">Jai Home Needs</p>
              <p>{STORE.address}, {STORE.city}</p>
              <p>Open {hour12(STORE.opens)} to {hour12(STORE.closes)}. Questions? Call the counter.</p>
            </div>
            <div className="staff-links">
              <a className="counter-link" href={`tel:${STORE.tel}`}>Call {STORE.phone}</a>
            </div>
          </footer>
        </main>

        <div className="bill-col">
          <Bill {...billProps} />
        </div>
      </div>

      {/* mobile bill strip */}
      <AnimatePresence>
        {t.count > 0 && (
          <motion.button
            type="button"
            className="strip"
            data-bill-target
            onClick={() => go('/bill')}
            initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <span className="strip-l"><b className="tnum">{t.count}</b> {t.count === 1 ? 'item' : 'items'} on your bill</span>
            <span className="strip-r">₹<CountUp value={t.grand} /> <span aria-hidden="true">→</span></span>
          </motion.button>
        )}
      </AnimatePresence>
      {!t.count && <span data-bill-target className="strip-anchor" aria-hidden="true" />}

      <AnimatePresence>
        {sheet && (
          <motion.div className="sheet-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
            <motion.div
              className="sheet" role="dialog" aria-modal="true" aria-label="Your bill"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button type="button" className="sheet-close" onClick={close}>Back to shelves</button>
              <Bill {...billProps} inSheet />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {checkout && (
          <Checkout
            cart={cart} mode={mode} setMode={setMode} bag={bag} area={area} setArea={setArea}
            onClose={close} clear={clear}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
