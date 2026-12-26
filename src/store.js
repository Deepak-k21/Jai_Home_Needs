// What the site knows: products and orders come from the server (/api); the cart and the
// customer's own order list stay on their phone.
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react'

export const LOW_STOCK = 5
export const STAGES = {
  deliver: ['New order', 'Packed', 'Out for delivery', 'Delivered'],
  pickup: ['New order', 'Packing', 'Ready at the counter', 'Picked up'],
}

const read = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb } catch { return fb } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode or storage full */ } }

// clear what earlier versions left behind
try { ['jhn.orders.v1', 'jhn.catalog.v1', 'jhn.myorders.v1', 'jhn.proof.v1', 'jhn.shoporders.v1', 'jhn.catalog.draft.v1'].forEach((k) => localStorage.removeItem(k)) } catch { /* */ }

/** useState that survives the phone reloading the tab, e.g. after switching to a UPI app */
export function useKept(key, init) {
  const [v, setV] = useState(() => { try { return JSON.parse(sessionStorage.getItem(key)) ?? init } catch { return init } })
  useEffect(() => { try { sessionStorage.setItem(key, JSON.stringify(v)) } catch { /* */ } }, [key, v])
  return [v, setV]
}

/* ---------------- server ---------------- */
const STAFF = 'jhn.staff'
export async function call(action, { body, query = '', staff = false } = {}) {
  let r
  try {
    r = await fetch(`/api?do=${action}${query}`, {
      method: body ? 'POST' : 'GET',
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(staff ? { 'x-staff': read(STAFF, '') } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch { throw Object.assign(new Error('No internet connection. Check your signal and try again.'), { offline: true }) }
  const data = await r.json().catch(() => null)
  if (r.ok && data) return data
  if (r.status === 401 && staff) signOut()
  throw Object.assign(new Error(data?.error || 'The shop system had a problem. Please try again.'), { status: r.status, code: data?.code })
}

function box(value) {
  const subs = new Set()
  return {
    get: () => value,
    set: (v) => { value = v; subs.forEach((f) => f()) },
    use: () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => value),
  }
}

/* ---------------- staff sign-in ---------------- */
const signedIn = box(!!read(STAFF, ''))
export const useSignedIn = signedIn.use
export async function signIn(password) {
  const { token } = await call('login', { body: { password } })
  write(STAFF, token)
  signedIn.set(true)
}
export function signOut() {
  try { localStorage.removeItem(STAFF) } catch { /* */ }
  shop.set({ list: [], version: '', ready: false, error: '' })
  signedIn.set(false)
}

/* ---------------- products + stock ---------------- */
const catalog = box({ list: [], ready: false, open: true, error: '' })
let saving = 0
export async function refreshCatalog(fresh = true) {
  try {
    const { products, open } = await call('products', { query: fresh ? `&fresh=${Date.now()}` : '' })
    if (!saving) catalog.set({ list: products, ready: true, open, error: '' })
  } catch (e) { catalog.set({ ...catalog.get(), error: e.message }) }
}
/** show the change at once, save it, then take the server's word for it */
async function save(change, body) {
  saving++
  catalog.set({ ...catalog.get(), list: change(catalog.get().list), error: '' })
  let error = ''
  try { await call('product', { body, staff: true }) } catch (e) { error = e.message }
  saving--
  if (!saving) await refreshCatalog()
  if (error) catalog.set({ ...catalog.get(), error: `Not saved. ${error}` })
  return error
}
const patch = (id, f) => (list) => list.map((p) => (p.id === id ? { ...p, ...f(p) } : p))
export const updateProduct = (id, product) => save(patch(id, () => product), { id, product })
export const adjustStock = (id, add) => save(patch(id, (p) => ({ stock: Math.max(0, p.stock + add) })), { id, add })
export const addProduct = (product) => save((l) => l, { product })
export const deleteProduct = (id) => save((l) => l.filter((p) => p.id !== id), { id, remove: true })

export async function setTakingOrders(open) {
  try { await call('open', { body: { open }, staff: true }); await refreshCatalog() } catch (e) { catalog.set({ ...catalog.get(), error: `Not saved. ${e.message}` }) }
}

export function useCatalog() {
  const c = catalog.use()
  useEffect(() => {
    refreshCatalog(false)
    const back = () => { if (!document.hidden) refreshCatalog(false) }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [])
  const byId = useMemo(() => Object.fromEntries(c.list.map((p) => [p.id, p])), [c.list])
  return useMemo(() => ({ ...c, byId }), [c, byId])
}
export const CatalogContext = createContext({ list: [], byId: {} })
export const useCat = () => useContext(CatalogContext)

/* ---------------- the shop's orders, for counter and admin ---------------- */
const POLL = 15000
const shop = box({ list: [], version: '', ready: false, error: '' })
async function refreshOrders() {
  try {
    const r = await call('orders', { staff: true, query: `&v=${shop.get().version}` })
    if (r.same) { if (shop.get().error) shop.set({ ...shop.get(), error: '' }); return }
    const first = !shop.get().ready
    shop.set({ list: r.orders, version: r.version, ready: true, error: '' })
    if (!first) refreshCatalog() // an order changes stock too
  } catch (e) { shop.set({ ...shop.get(), error: e.message }) }
}
export function useOrders({ always = false } = {}) {
  const s = shop.use()
  useEffect(() => {
    refreshOrders()
    const t = setInterval(() => { if (always || !document.hidden) refreshOrders() }, POLL)
    const back = () => { if (!document.hidden) refreshOrders() }
    document.addEventListener('visibilitychange', back)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', back) }
  }, [always])
  return s
}
export async function changeOrder(id, change) {
  try {
    const { order } = await call('order-change', { body: { id, ...change }, staff: true })
    shop.set({ ...shop.get(), list: shop.get().list.map((o) => (o.id === id ? order : o)), error: '' })
    if (change.cancel) refreshCatalog()
  } catch (e) { shop.set({ ...shop.get(), error: e.message }) }
}
export const loadProof = (id) => call('proof', { staff: true, query: `&id=${id}` }).then((r) => r.url)

/* ---------------- the customer's cart and orders ---------------- */
export const loadCart = () => read('jhn.cart.v1', {})
export const saveCart = (c) => write('jhn.cart.v1', c)
let mine = null // also kept in memory for phones that block storage
export const myOrders = () => mine ?? (mine = read('jhn.mine.v1', []))
export function keepMyOrder(order) {
  mine = [order, ...myOrders().filter((o) => o.id !== order.id)].slice(0, 20)
  write('jhn.mine.v1', mine)
}

// One key per order, so a retry on a weak signal never orders twice.
// A key that already belongs to one of this phone's orders is never used again.
let orderKey = ''
export function keyForNextOrder() {
  try { orderKey ||= sessionStorage.getItem('jhn.key') || '' } catch { /* */ }
  if (!orderKey || myOrders().some((o) => o.key === orderKey)) {
    orderKey = crypto.randomUUID()
    try { sessionStorage.setItem('jhn.key', orderKey) } catch { /* */ }
  }
  return orderKey
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}
export const clock = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const dayTime = (t) => `${new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${clock(t)}`
