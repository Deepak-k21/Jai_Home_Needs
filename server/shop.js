// Orders, stock, products and staff sign-in.
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import { sql, tx, hasDb } from './db.js'
import { START } from './catalog.js'
import { totals } from '../src/totals.js'
import { AREAS, AISLES, isUpi } from '../src/data.js'

const DAY = 86400
const MAX_IMAGE = 900_000

class Stop extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code } }
const json = (data, headers = {}) => Response.json(data, { headers: { 'Cache-Control': 'no-store', ...headers } })
const text = (v, max) => String(v ?? '').trim().slice(0, max)
const base64 = (dataUrl) => dataUrl.split(',')[1]
const isImage = (v) => typeof v === 'string' && v.length <= MAX_IMAGE && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)

/* ---------------- staff ---------------- */
const sign = (exp) => createHmac('sha256', process.env.STAFF_PASSWORD).update(String(exp)).digest('hex')
const same = (a, b) => { const x = createHmac('sha256', 'cmp').update(a).digest(), y = createHmac('sha256', 'cmp').update(b).digest(); return timingSafeEqual(x, y) }

async function limit(req, name, max, seconds) {
  const ip = req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim()
  const k = `limit:${name}:${ip}:${Math.floor(Date.now() / 1000 / seconds)}`
  const [{ n }] = await sql(`insert into shop.limits values ($1, 1, now() + $2::int * interval '1 second')
    on conflict (k) do update set n = limits.n + 1 returning n`, [k, seconds])
  if (n > max) throw new Stop(429, 'Too many tries. Wait a while and try again.')
}

async function login(req, body) {
  if ((process.env.STAFF_PASSWORD || '').length < 8) throw new Stop(503, 'Set STAFF_PASSWORD (8 letters or more) in Vercel, then redeploy.')
  await limit(req, 'login', 10, 900)
  if (!same(String(body.password || ''), process.env.STAFF_PASSWORD)) throw new Stop(403, 'That password is not right.')
  const exp = Date.now() + 30 * DAY * 1000
  return json({ token: `${exp}.${sign(exp)}` })
}

function staffOnly(req) {
  const [exp, sig] = (req.headers.get('x-staff') || '').split('.')
  if (!process.env.STAFF_PASSWORD || !sig || !(Number(exp) > Date.now()) || !same(sig, sign(exp))) throw new Stop(401, 'Sign in again.')
}

/* ---------------- products + stock ---------------- */
const asProduct = (r) => ({ ...r.data, stock: r.stock })
const products = async () => (await sql('select data, stock from shop.products order by pos, id')).map(asProduct)

async function changeProduct(body) {
  const id = text(body.id, 40)
  if (body.add) { // stock up or down by a few
    const n = Number(body.add)
    if (!Number.isInteger(n) || Math.abs(n) > 10000) throw new Stop(400, 'Stock must be a whole number.')
    const [known] = await sql('update shop.products set stock = greatest(0, stock + $2::int) where id = $1 returning id', [id, n])
    if (!known) throw new Stop(404, 'That product was removed.')
    return json({ ok: true })
  }
  if (body.remove) {
    await sql('delete from shop.products where id = $1', [id])
    return json({ ok: true })
  }

  const isNew = !id
  const pid = id || `c${Date.now().toString(36)}${randomInt(1296).toString(36)}`
  const change = body.product || {}
  await tx(async (q) => {
    const [old] = await q('select data from shop.products where id = $1 for update', [pid])
    if (!isNew && !old) throw new Stop(404, 'That product was removed.')
    const f = { ...(old ? old.data : { active: true }), ...change }
    const p = {
      id: pid, aisle: f.aisle, brand: text(f.brand, 60), name: text(f.name, 80), size: text(f.size, 40),
      mrp: Math.round(Number(f.mrp)), price: Math.round(Number(f.price)), pack: text(f.pack, 20) || 'box',
      color: /^#[0-9a-f]{6}$/i.test(f.color) ? f.color : '#2f6db5', tag: text(f.tag, 24) || null, ta: text(f.ta, 60), active: f.active !== false, image: '',
    }
    if (!p.name || !p.brand || !p.size || !AISLES.some((a) => a.id === p.aisle)) throw new Stop(400, 'Name, brand, size and aisle are needed.')
    if (!(p.mrp > 0) || !(p.price > 0) || p.price > p.mrp) throw new Stop(400, 'Price must be above ₹0 and not above MRP.')
    const stock = change.stock === undefined ? null : Number(change.stock)
    if (stock !== null && (!Number.isInteger(stock) || stock < 0 || stock > 1e6)) throw new Stop(400, 'Stock must be a whole number.')

    const newPhoto = isImage(f.image)
    if (newPhoto) p.image = `/api?do=photo&id=${pid}&v=${Date.now().toString(36)}` // kept apart so the product list stays small
    else if (String(f.image || '').startsWith(`/api?do=photo&id=${pid}&`)) p.image = f.image
    await q(`insert into shop.products (id, pos, data, stock) values ($1, $2, $3::text::jsonb, coalesce($4::int, 0))
      on conflict (id) do update set data = excluded.data, stock = coalesce($4::int, products.stock)`, [pid, Date.now(), JSON.stringify(p), stock])
    if (newPhoto) await q(`insert into shop.photos values ($1, decode($2, 'base64')) on conflict (id) do update set data = excluded.data`, [pid, base64(f.image)])
    else if (!p.image) await q('delete from shop.photos where id = $1', [pid])
  })
  return json({ ok: true, id: pid })
}

async function photo(id) {
  const [row] = await sql('select data from shop.photos where id = $1', [text(id, 40)])
  if (!row) throw new Stop(404, 'No photo.')
  return new Response(Buffer.from(row.data), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } })
}

/* ---------------- orders ---------------- */
/** e.g. JHN2612-K7QF: day + month in India, then four letters that can't be misread */
function newOrderId() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const d = new Date(Date.now() + 330 * 60000).toISOString()
  return `JHN${d.slice(8, 10)}${d.slice(5, 7)}-${Array.from({ length: 4 }, () => abc[randomInt(32)]).join('')}`
}
const goodKey = (k) => /^[\w-]{20,64}$/.test(k || '')
const byKey = async (key) => (goodKey(key) ? (await sql('select data from shop.orders where key = $1', [key]))[0]?.data : null)
/** the shop's screens watch this number, so asking "anything new?" costs one tiny read */
const bump = (q) => q(`insert into shop.meta values ('version', 1) on conflict (k) do update set n = meta.n + 1`)
const moveStock = (q, items, sign) => q(`update shop.products p set stock = p.stock + $2::int * i.q
  from jsonb_to_recordset($1::text::jsonb) as i(id text, q int) where p.id = i.id`, [JSON.stringify(items), sign])
/** lock the products first, always in the same order, so two orders never wait on each other */
const lockProducts = (q, ids) => q(`select data, stock from shop.products
  where id in (select jsonb_array_elements_text($1::text::jsonb)) order by id for update`, [JSON.stringify(ids)])

async function placeOrder(req, b) {
  if (!goodKey(b.key)) throw new Stop(400, 'Reload the page and try again.')
  const already = await byKey(b.key) // the phone retried after a weak signal: same order, not a second one
  if (already) return json({ order: already })
  await limit(req, 'order', 30, 3600)

  const c = b.customer || {}
  const customer = { name: text(c.name, 80), phone: text(c.phone, 20).replace(/\D/g, '').slice(-10), door: text(c.door, 80), street: text(c.street, 120), landmark: text(c.landmark, 120), note: text(c.note, 240) }
  const mode = b.mode === 'pickup' ? 'pickup' : 'deliver'
  const area = AREAS.find((a) => a.id === b.area)
  if (!customer.name || !/^[6-9]\d{9}$/.test(customer.phone)) throw new Stop(400, 'Check your name and mobile number.')
  if (mode === 'deliver' && (!customer.door || !customer.street || !area)) throw new Stop(400, 'Check your address.')
  if (!['upi-scan', 'upi-id', 'cash', ...(mode === 'pickup' ? ['card'] : [])].includes(b.pay)) throw new Stop(400, 'Choose how to pay.')
  if (isUpi(b.pay) && !isImage(b.proof)) throw new Stop(400, 'Add your payment screenshot.')

  const cart = Object.fromEntries(Object.entries(b.cart || {}).slice(0, 100))
  const ids = Object.keys(cart)
  if (!ids.length) throw new Stop(400, 'Your bill is empty.')
  if (ids.some((id) => !Number.isInteger(cart[id]) || cart[id] < 1 || cart[id] > 20)) throw new Stop(400, 'Check the quantities on your bill.')

  const order = await tx(async (q) => {
    const byId = Object.fromEntries((await lockProducts(q, ids)).map((r) => [r.data.id, asProduct(r)]))
    if (ids.some((id) => !Object.hasOwn(byId, id) || !byId[id].active)) throw new Stop(409, 'Something on your bill is no longer sold. We updated the bill; please check it.', 'changed')
    const items = ids.map((id) => { const p = byId[id]; return { id, q: cart[id], name: p.name, brand: p.brand, size: p.size, price: p.price, mrp: p.mrp } })
    const o = { id: newOrderId(), key: b.key, createdAt: Date.now(), mode, pay: b.pay, when: text(b.when, 60) || 'now', bag: !!b.bag, area: area || AREAS[0], customer, items, totals: null, stage: 0, paid: false, cancelled: false }

    const [mine] = await q('insert into shop.orders (id, key, data) values ($1, $2, $3::text::jsonb) on conflict (key) do nothing returning id', [o.id, o.key, JSON.stringify(o)])
    if (!mine) return null // the same order arrived twice at the same moment; the first one counts

    const short = items.filter((it) => byId[it.id].stock < it.q)
    if (short.length) throw new Stop(409, `Not enough left of ${short.map((x) => x.name).join(', ')}. We updated your bill; please check it.`, 'changed')
    o.totals = totals(cart, mode, !!b.bag, byId)
    if (o.totals.grand !== b.expected) throw new Stop(409, `Prices changed while you were shopping. The total is now ₹${o.totals.grand}. Please check and place the order again.`, 'changed')

    await q('update shop.orders set data = $2::text::jsonb where id = $1', [o.id, JSON.stringify(o)])
    await moveStock(q, items, -1)
    if (isUpi(b.pay)) await q(`insert into shop.proofs (order_id, data) values ($1, decode($2, 'base64'))`, [o.id, base64(b.proof)])
    await bump(q)
    return o
  })
  return json({ order: order || await byKey(b.key) })
}

async function listOrders(seen) {
  const [v] = await sql(`select n from shop.meta where k = 'version'`)
  const version = String(v?.n ?? 0)
  if (seen === version) return json({ same: true })
  const rows = await sql(`select data - 'key' as data from shop.orders where created_at > now() - interval '8 days' order by created_at desc`)
  return json({ version, orders: rows.map((r) => r.data) })
}

async function changeOrder(b) {
  const order = await tx(async (q) => {
    const [row] = await q('select data from shop.orders where id = $1 for update', [text(b.id, 30)])
    const o = row?.data
    if (!o) throw new Stop(404, 'Order not found.')
    if (o.cancelled) throw new Stop(409, 'This order was cancelled.')
    if (b.cancel) {
      if (o.stage >= 3) throw new Stop(409, 'This order is already finished.')
      await lockProducts(q, o.items.map((it) => it.id))
      await moveStock(q, o.items, 1)
      o.cancelled = true
    }
    if (typeof b.paid === 'boolean') o.paid = b.paid
    if (b.stage !== undefined) {
      if (![1, 2, 3].includes(b.stage)) throw new Stop(400, 'Unknown step.')
      if (isUpi(o.pay) && !o.paid) throw new Stop(409, 'Check the payment first.')
      o.stage = b.stage
    }
    await q('update shop.orders set data = $2::text::jsonb where id = $1', [o.id, JSON.stringify(o)])
    await bump(q)
    return o
  })
  const { key, ...rest } = order
  return json({ order: rest })
}

async function proof(id) {
  const [row] = await sql('select data from shop.proofs where order_id = $1', [text(id, 30)])
  return json({ url: row ? `data:image/jpeg;base64,${Buffer.from(row.data).toString('base64')}` : null })
}

/* ---------------- router ---------------- */
export async function handle(req) {
  try {
    const q = new URL(req.url, 'http://local').searchParams
    const act = `${req.method} ${q.get('do')}`
    if (!hasDb()) {
      if (act === 'GET products') return json({ products: START, open: false })
      throw new Stop(503, 'Online ordering is not switched on yet. Please call the shop.')
    }
    const body = async () => {
      if (Number(req.headers.get('content-length') || 0) > 3_000_000) throw new Stop(413, 'That picture is too large.')
      const b = await req.json().catch(() => null)
      if (!b || typeof b !== 'object') throw new Stop(400, 'Bad request.')
      return b
    }
    switch (act) {
      case 'GET products': {
        let list
        try { list = await products() } catch (e) { // database asleep or unreachable: the shop can still be looked at
          console.error(e)
          return json({ products: START, open: false, down: true })
        }
        return json({ products: list, open: true }, q.has('fresh') ? {} : { 'Cache-Control': 'public, max-age=0, s-maxage=15' })
      }
      case 'GET photo': return await photo(q.get('id'))
      case 'POST order': return await placeOrder(req, await body())
      case 'GET order': { const o = await byKey(q.get('key')); if (!o) throw new Stop(404, 'Order not found.'); return json({ order: o }) }
      case 'POST login': return await login(req, await body())
    }
    staffOnly(req)
    switch (act) {
      case 'GET orders': return await listOrders(q.get('v'))
      case 'POST order-change': return await changeOrder(await body())
      case 'GET proof': return await proof(q.get('id'))
      case 'POST product': return await changeProduct(await body())
    }
    throw new Stop(404, 'Not found.')
  } catch (e) {
    if (!(e instanceof Stop)) console.error(e)
    return Response.json({ error: e instanceof Stop ? e.message : 'The shop system had a problem. Please try again, or call the shop.', code: e.code }, { status: e.status || 500, headers: { 'Cache-Control': 'no-store' } })
  }
}
