import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import Shop from './Shop.jsx'
import Order from './Order.jsx'
import Art from './Art.jsx'
import { loadCart, saveCart, useCatalog, CatalogContext } from './store.js'

// staff screens load only when opened, so customers download less
const Counter = lazy(() => import('./Counter.jsx'))
const Admin = lazy(() => import('./Admin.jsx'))

const pageOf = (route) => ['order', 'counter', 'admin'].find((p) => route.startsWith(`/${p}`)) || 'shop'

function useHash() {
  const get = () => window.location.hash.replace(/^#/, '') || '/'
  const [h, setH] = useState(get)
  const page = useRef(pageOf(h))
  useEffect(() => {
    const on = () => {
      const next = get()
      setH(next)
      // the bill and checkout open over the shop, so keep the customer's place on the shelves
      if (pageOf(next) !== page.current) { page.current = pageOf(next); window.scrollTo(0, 0) }
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return h
}

export default function App() {
  const route = useHash()
  const [cart, setCart] = useState(loadCart)
  const [flyers, setFlyers] = useState([])
  const cat = useCatalog()
  const stockOf = (id) => { const p = cat.byId[id]; return p && p.active ? p.stock : 0 }

  useEffect(() => { saveCart(cart) }, [cart])

  // keep the bill honest when stock changes (another tab, admin edits, a placed order)
  useEffect(() => {
    setCart((c) => {
      let changed = false
      const n = {}
      for (const [id, q] of Object.entries(c)) {
        const max = stockOf(id)
        if (max <= 0) { changed = true; continue }
        n[id] = Math.min(q, max)
        if (n[id] !== q) changed = true
      }
      return changed ? n : c
    })
  }, [cat.list]) // eslint-disable-line react-hooks/exhaustive-deps

  const setQty = useCallback((id, q) => {
    setCart((c) => {
      const n = { ...c }
      if (q <= 0) delete n[id]; else n[id] = Math.min(q, 20, stockOf(id))
      return n
    })
  }, [cat.byId]) // eslint-disable-line react-hooks/exhaustive-deps

  const add = useCallback((id, fromEl) => {
    const max = Math.min(20, stockOf(id))
    if (max <= 0) return
    setCart((c) => ({ ...c, [id]: Math.min((c[id] || 0) + 1, max) }))
    if (!fromEl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const target = [...document.querySelectorAll('[data-bill-target]')].find((el) => el.getClientRects().length > 0)
    if (!target) return
    const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect()
    const key = Math.random().toString(36).slice(2)
    setFlyers((f) => [...f, {
      key, id, x: a.left + a.width / 2 - 22, y: a.top + a.height / 2 - 26,
      dx: b.left + Math.min(b.width / 2, 60) - (a.left + a.width / 2), dy: b.top + b.height / 2 - (a.top + a.height / 2),
    }])
    setTimeout(() => {
      setFlyers((f) => f.filter((x) => x.key !== key))
      target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump')
    }, 620)
  }, [cat.byId]) // eslint-disable-line react-hooks/exhaustive-deps

  const clear = useCallback(() => setCart({}), [])

  let page
  const kind = pageOf(route)
  if (kind === 'order') page = <Order key={route} id={route.split('/')[2]} />
  else if (kind === 'counter') page = <Counter code={route.startsWith('/counter/add/') ? route.slice(13) : ''} />
  else if (kind === 'admin') page = <Admin />
  else page = <Shop route={route} cart={cart} add={add} setQty={setQty} clear={clear} />

  return (
    <CatalogContext.Provider value={cat}>
      <Suspense fallback={<p className="loading">Opening…</p>}>{page}</Suspense>
      <div className="flyers" aria-hidden="true">
        <AnimatePresence>
          {flyers.map((f) => (
            <motion.div
              key={f.key}
              className="flyer"
              style={{ left: f.x, top: f.y }}
              initial={{ x: 0, y: 0, scale: 1, rotate: 0 }}
              animate={{ x: [0, f.dx * 0.45, f.dx], y: [0, Math.min(f.dy, 0) - 90, f.dy], scale: [1, 0.85, 0.35], rotate: [0, -12, 8] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: [0.3, 0, 0.2, 1], times: [0, 0.45, 1] }}
            >
              {cat.byId[f.id] && <Art p={cat.byId[f.id]} />}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </CatalogContext.Provider>
  )
}
