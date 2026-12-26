// Everything the site remembers, kept in the browser. There is no server:
//  - a customer's own orders stay on their phone, and reach the shop as a WhatsApp message (see order.js)
//  - the shop adds an order to the counter screen by opening the link inside that message
//  - products and stock come from catalog.json; admin edits are a draft until that file is published
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import PUBLISHED from './catalog.json'

const MINE = 'jhn.myorders.v1'
const PROOF = 'jhn.proof.v1'
const SHOP = 'jhn.shoporders.v1'
const DRAFT = 'jhn.catalog.draft.v1'
const CART = 'jhn.cart.v1'

export const STAGES = {
  deliver: ['New order', 'Packed', 'Out for delivery', 'Delivered'],
  pickup: ['New order', 'Packing', 'Ready at the counter', 'Picked up'],
}

const read = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb } catch { return fb } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false /* private mode or storage full */ } }

// clear what the earlier demo version left behind
try { ['jhn.orders.v1', 'jhn.catalog.v1'].forEach((k) => localStorage.removeItem(k)) } catch { /* */ }

/** useState that survives the phone reloading the tab, e.g. after switching to a UPI app */
export function useKept(key, init) {
  const [v, setV] = useState(() => { try { return JSON.parse(sessionStorage.getItem(key)) ?? init } catch { return init } })
  useEffect(() => { try { sessionStorage.setItem(key, JSON.stringify(v)) } catch { /* */ } }, [key, v])
  return [v, setV]
}

function useSynced(load, event) {
  const [v, setV] = useState(load)
  useEffect(() => {
    const sync = () => setV(load())
    window.addEventListener('storage', sync)
    window.addEventListener(event, sync)
    return () => { window.removeEventListener('storage', sync); window.removeEventListener(event, sync) }
  }, [load, event])
  return v
}

export const loadCart = () => read(CART, {})
export const saveCart = (c) => write(CART, c)

/* ---------------- the customer's own orders ---------------- */
let mine = null // also held in memory, so an order is never lost when storage is blocked or full
let proof = null
export const myOrders = () => mine ?? (mine = read(MINE, []))
export function saveMyOrder(order, proofUrl) {
  mine = [order, ...myOrders()].slice(0, 20)
  write(MINE, mine)
  proof = proofUrl ? { id: order.id, url: proofUrl } : null
  if (proof) write(PROOF, proof) // only the latest screenshot is kept
}
export const proofFor = (id) => { const p = proof ?? read(PROOF, null); return p?.id === id ? p.url : null }

/* ---------------- the shop's counter ---------------- */
const loadShop = () => read(SHOP, [])
const saveShop = (o) => { const ok = write(SHOP, o); window.dispatchEvent(new Event('jhn-orders')); return ok }
export const useOrders = () => useSynced(loadShop, 'jhn-orders')
export const clearShopOrders = () => saveShop([])

/** returns 'added', 'known' or 'full'. A new order takes its items off the shelf. */
export function addShopOrder(order) {
  const all = loadShop()
  if (all.some((o) => o.id === order.id)) return 'known'
  if (!saveShop([order, ...all])) return 'full'
  moveStock(order, -1)
  return 'added'
}
export const updateOrder = (id, patch) => saveShop(loadShop().map((o) => (o.id === id ? { ...o, ...patch } : o)))
export function cancelOrder(id) {
  const o = loadShop().find((x) => x.id === id)
  if (!o) return
  moveStock(o, 1)
  saveShop(loadShop().filter((x) => x.id !== id))
}

/* ---------------- catalog + stock ---------------- */
export const LOW_STOCK = 5

const loadCatalog = () => { const c = read(DRAFT, null); return Array.isArray(c) && c.length ? c : PUBLISHED }
const saveCatalog = (c) => { const ok = write(DRAFT, c); window.dispatchEvent(new Event('jhn-catalog')); return ok }

/** drop this browser's edits and go back to what customers see */
export function discardDraft() {
  try { localStorage.removeItem(DRAFT) } catch { /* */ }
  window.dispatchEvent(new Event('jhn-catalog'))
}
export const hasUnpublished = (list) => list !== PUBLISHED && JSON.stringify(list) !== JSON.stringify(PUBLISHED)
export const catalogFile = (list) => '[\n' + list.map((p) => '  ' + JSON.stringify(p)).join(',\n') + '\n]\n'

export const updateProduct = (id, patch) => saveCatalog(loadCatalog().map((p) => (p.id === id ? { ...p, ...patch } : p)))
export const adjustStock = (id, delta) => saveCatalog(loadCatalog().map((p) => (p.id === id ? { ...p, stock: Math.max(0, (p.stock || 0) + delta) } : p)))
export const addProduct = (p) => saveCatalog([...loadCatalog(), { ...p, id: 'c' + Date.now().toString(36), active: true }])
export const deleteProduct = (id) => saveCatalog(loadCatalog().filter((p) => p.id !== id))
function moveStock(order, sign) {
  const q = Object.fromEntries(order.items.map((it) => [it.id, it.q]))
  saveCatalog(loadCatalog().map((p) => (q[p.id] ? { ...p, stock: Math.max(0, p.stock + sign * q[p.id]) } : p)))
}

export function useCatalog() {
  const list = useSynced(loadCatalog, 'jhn-catalog')
  const byId = useMemo(() => Object.fromEntries(list.map((p) => [p.id, p])), [list])
  return { list, byId }
}
export const CatalogContext = createContext({ list: [], byId: {} })
export const useCat = () => useContext(CatalogContext)

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}

export const clock = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const dayTime = (t) => `${new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${clock(t)}`
