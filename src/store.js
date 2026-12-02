// Local "backend" for the demo: orders live in localStorage so the customer
// tracking screen and the shop's counter screen (another tab) stay in sync.
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { PRODUCTS, AREAS } from './data.js'

const KEY = 'jhn.orders.v1'
const CART = 'jhn.cart.v1'
export const STEP_MS = 9000 // demo clock: each stage takes ~9 s

export const STAGES = {
  deliver: ['Bill printed', 'Packed at the counter', 'Out on Sathy Road', 'Delivered'],
  pickup: ['Bill printed', 'Packing your bag', 'Ready at the counter', 'Picked up'],
}

const read = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb } catch { return fb } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false /* private mode or storage full */ } }

export const loadOrders = () => read(KEY, [])
export const saveOrders = (o) => { write(KEY, o); window.dispatchEvent(new Event('jhn-orders')) }
export const loadCart = () => read(CART, {})
export const saveCart = (c) => write(CART, c)

/* ---------------- catalog + stock ---------------- */
const CAT = 'jhn.catalog.v1'
export const LOW_STOCK = 5

function seedCatalog() {
  return PRODUCTS.map((p, i) => {
    let stock = ((i * 37 + 11) % 46) + 1
    if (p.name === 'Grape soda') stock = 0
    if (p.name === 'Popular pressure cooker') stock = 2
    if (p.name === 'Butter') stock = 4
    return { ...p, stock, active: true }
  })
}

export function loadCatalog() {
  const c = read(CAT, null)
  if (Array.isArray(c) && c.length) return c
  const seeded = seedCatalog()
  write(CAT, seeded)
  return seeded
}
export const saveCatalog = (c) => { const ok = write(CAT, c); window.dispatchEvent(new Event('jhn-catalog')); return ok }
export const resetCatalog = () => saveCatalog(seedCatalog())

export function updateProduct(id, patch) {
  return saveCatalog(loadCatalog().map((p) => (p.id === id ? { ...p, ...patch } : p)))
}
export function adjustStock(id, delta) {
  saveCatalog(loadCatalog().map((p) => (p.id === id ? { ...p, stock: Math.max(0, (p.stock || 0) + delta) } : p)))
}
export function addProduct(p) {
  const id = 'c' + Date.now().toString(36)
  return saveCatalog([...loadCatalog(), { ...p, id, active: true }]) ? id : null
}
export function deleteProduct(id) { saveCatalog(loadCatalog().filter((p) => p.id !== id)) }

export function useCatalog() {
  const [list, setList] = useState(loadCatalog)
  useEffect(() => {
    const sync = () => setList(loadCatalog())
    window.addEventListener('storage', sync)
    window.addEventListener('jhn-catalog', sync)
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('jhn-catalog', sync) }
  }, [])
  const byId = useMemo(() => Object.fromEntries(list.map((p) => [p.id, p])), [list])
  return { list, byId }
}

export const CatalogContext = createContext({ list: [], byId: {} })
export const useCat = () => useContext(CatalogContext)

/** placing an order takes the items off the shelf */
export function addOrder(order) {
  const take = Object.fromEntries(order.items.map((it) => [it.id, it.q]))
  saveCatalog(loadCatalog().map((p) => (take[p.id] ? { ...p, stock: Math.max(0, p.stock - take[p.id]) } : p)))
  saveOrders([order, ...loadOrders()])
}

/** sample history so the admin overview has something to show in a demo */
export function seedSampleSales(days = 7) {
  const cat = loadCatalog().filter((p) => p.active)
  const names = ['Priya', 'Karthik', 'Meena', 'Senthil', 'Divya', 'Arun', 'Lakshmi', 'Vignesh', 'Revathi', 'Suresh']
  const out = []
  const now = Date.now()
  let n = 0
  for (let d = days - 1; d >= 0; d--) {
    const count = 3 + ((d * 7 + 5) % 5)
    for (let k = 0; k < count; k++) {
      const t = new Date(now - d * 864e5)
      t.setHours(8 + ((k * 5 + d * 3) % 12), (k * 17 + d * 11) % 60, 0, 0)
      if (t.getTime() > now) t.setTime(now - (k + 1) * 6e5)
      const lines = 1 + ((k + d) % 5)
      const items = []
      for (let j = 0; j < lines; j++) {
        const p = cat[(n * 13 + j * 29 + d * 7) % cat.length]
        if (items.some((x) => x.id === p.id)) continue
        const q = 1 + ((j + k) % 3 === 0 ? 1 : 0)
        items.push({ id: p.id, q, name: p.name, brand: p.brand, size: p.size, price: p.price, mrp: p.mrp, aisle: p.aisle })
      }
      const sum = items.reduce((s, x) => s + x.q * x.price, 0)
      const mrp = items.reduce((s, x) => s + x.q * x.mrp, 0)
      const mode = k % 4 === 3 ? 'pickup' : 'deliver'
      const delivery = mode === 'pickup' || sum >= 299 ? 0 : 25
      out.push({
        id: 'JHN' + (2000 + n), createdAt: t.getTime(), auto: false, stage: 3, mode, pay: ['upi', 'cash', 'upi'][k % 3], when: 'now', sample: true,
        area: AREAS[(n + d) % AREAS.length], customer: { name: names[n % names.length], phone: '98' + String(43000000 + n * 7919).slice(0, 8), door: String(10 + n), street: 'Sample St', landmark: '', note: '' },
        items, bag: false,
        totals: { items: sum, mrp, count: items.reduce((s, x) => s + x.q, 0), saved: mrp - sum, bigBill: 0, delivery, bagFee: 0, grand: sum + delivery },
      })
      n++
    }
  }
  saveOrders([...loadOrders().filter((o) => !o.sample), ...out].sort((a, b) => b.createdAt - a.createdAt))
}

export function updateOrder(id, patch) {
  saveOrders(loadOrders().map((o) => (o.id === id ? { ...o, ...patch } : o)))
}

export function stageOf(order, now = Date.now()) {
  if (!order.auto) return order.stage
  return Math.min(3, Math.floor((now - order.createdAt) / STEP_MS))
}

/** fraction 0..1 of the way through the current stage (auto mode only) */
export function stageProgress(order, now = Date.now()) {
  if (!order.auto) return 0.5
  const s = stageOf(order, now)
  if (s >= 3) return 1
  return ((now - order.createdAt) % STEP_MS) / STEP_MS
}

export function useOrders() {
  const [orders, setOrders] = useState(loadOrders)
  useEffect(() => {
    const sync = () => setOrders(loadOrders())
    window.addEventListener('storage', sync)
    window.addEventListener('jhn-orders', sync)
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('jhn-orders', sync) }
  }, [])
  return orders
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}

export const clock = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
