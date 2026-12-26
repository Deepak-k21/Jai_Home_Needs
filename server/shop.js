// Orders, stock, products and staff sign-in.
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import { setup } from './db.js'
import { totals } from '../src/totals.js'
import { AREAS, AISLES, isUpi } from '../src/data.js'

const DAY = 86400000
const MAX_IMAGE = 900_000

// the same for every visitor; set by handle()
let sql, batch, password = ''

class Stop extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code } }
const json = (data, headers = {}) => Response.json(data, { headers: { 'Cache-Control': 'no-store', ...headers } })
const text = (v, max) => String(v ?? '').trim().slice(0, max)
const base64 = (dataUrl) => dataUrl.split(',')[1]
const isImage = (v) => typeof v === 'string' && v.length <= MAX_IMAGE && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)

/* ---------------- staff ---------------- */
const sign = (exp, password) => createHmac('sha256', password).update(String(exp)).digest('hex')
const same = (a, b) => { const x = createHmac('sha256', 'cmp').update(a).digest(), y = createHmac('sha256', 'cmp').update(b).digest(); return timingSafeEqual(x, y) }

async function limit(ip, name, max, minutes) {
  const span = minutes * 60000, slot = Math.floor(Date.now() / span)
  const [{ n }] = await sql('insert into limits values (?, 1, ?) on conflict (k) do update set n = n + 1 returning n', [`${name}:${ip}:${slot}`, (slot + 1) * span])
  if (n > max) throw new Stop(429, 'Too many tries. Wait a while and try again.')
}

async function login(ip, body) {
  if (password.length < 8) throw new Stop(503, 'The staff password is not set yet (8 letters or more). See the README.')
  await limit(ip, 'login', 10, 15)
  if (!same(String(body.password || ''), password)) throw new Stop(403, 'That password is not right.')
  const exp = Date.now() + 30 * DAY
  return json({ token: `${exp}.${sign(exp, password)}` })
}

function staffOnly(req) {
  const [exp, sig] = (req.headers.get('x-staff') || '').split('.')
  if (!password || !sig || !(Number(exp) > Date.now()) || !same(sig, sign(exp, password))) throw new Stop(401, 'Sign in again.')
}

/* ---------------- products + stock ---------------- */
const asProduct = (r) => ({ ...JSON.parse(r.data), stock: r.stock })
const products = async () => (await sql('select data, stock from products order by pos, id')).map(asProduct)

/** the owner's on/off switch for online orders; off until it is turned on in /admin */
const takingOrders = async () => password.length >= 8 && !!(await sql(`select n from meta where k = 'open'`))[0]?.n

async function changeProduct(body) {
  const id = text(body.id, 40)
  if (body.add) { // stock up or down by a few
    const n = Number(body.add)
    if (!Number.isInteger(n) || Math.abs(n) > 10000) throw new Stop(400, 'Stock must be a whole number.')
    const [known] = await sql('update products set stock = max(0, stock + ?) where id = ? returning id', [n, id])
    if (!known) throw new Stop(404, 'That product was removed.')
    return json({ ok: true })
  }
  if (body.remove) {
    await sql('delete from products where id = ?', [id])
    return json({ ok: true })
  }

  const isNew = !id
  const pid = id || `c${Date.now().toString(36)}${randomInt(1296).toString(36)}`
  const change = body.product || {}
  for (let go = 0; go < 4; go++) {
    const [old] = await sql('select data from products where id = ?', [pid])
    if (!isNew && !old) throw new Stop(404, 'That product was removed.')
    const f = { ...(old ? JSON.parse(old.data) : { active: true }), ...change }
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
    const data = JSON.stringify(p)
    const [saved] = await batch([
      old // only if nobody else saved this product a moment ago; otherwise look again and retry
        ? ['update products set data = ?, stock = coalesce(?, stock) where id = ? and data = ?', [data, stock, pid, old.data]]
        : ['insert into products (id, pos, data, stock) values (?, ?, ?, ?)', [pid, Date.now(), data, stock || 0]],
      newPhoto
        ? ['insert into photos select id, ? from products where id = ? and data = ? on conflict (id) do update set data = excluded.data', [base64(f.image), pid, data]]
        : [`delete from photos where id in (select id from products where id = ? and json_extract(data, '$.image') = '')`, [pid]],
    ])
    if (saved) return json({ ok: true, id: pid })
  }
  throw new Stop(409, 'Someone else is changing this product. Please try again.')
}

async function photo(id) {
  const [row] = await sql('select data from photos where id = ?', [text(id, 40)])
  if (!row) throw new Stop(404, 'No photo.')
  return new Response(Buffer.from(row.data, 'base64'), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } })
}

/* ---------------- orders ---------------- */
/** e.g. JHN2612-K7QF: day + month in India, then four letters that can't be misread */
function newOrderId() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const d = new Date(Date.now() + 330 * 60000).toISOString()
  return `JHN${d.slice(8, 10)}${d.slice(5, 7)}-${Array.from({ length: 4 }, () => abc[randomInt(32)]).join('')}`
}
const goodKey = (k) => /^[\w-]{20,64}$/.test(k || '')
const ORDER = 'select data, stage, paid, cancelled from orders'
const asOrder = (r) => r && { ...JSON.parse(r.data), stage: r.stage, paid: !!r.paid, cancelled: !!r.cancelled }
const byKey = async (key) => (goodKey(key) ? asOrder((await sql(`${ORDER} where key = ?`, [key]))[0]) : null)
/** the shop's screens watch this number, so asking "anything new?" costs one tiny read */
const BUMP = [`insert into meta values ('version', 1) on conflict (k) do update set n = n + 1`]
const moveStock = (items, sign, when = '1', values = []) => [`update products set stock = stock + ? * i.q
  from (select json_extract(value, '$.id') id, json_extract(value, '$.q') q from json_each(?)) i where products.id = i.id and ${when}`, [sign, JSON.stringify(items), ...values]]

async function placeOrder(ip, b) {
  if (!goodKey(b.key)) throw new Stop(400, 'Reload the page and try again.')
  const already = await byKey(b.key) // the phone retried after a weak signal: same order, not a second one
  if (already) return json({ order: already })
  if (!(await takingOrders())) throw new Stop(503, 'The shop is not taking online orders right now. Please call the shop.', 'changed')
  await limit(ip, 'order', 30, 60)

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

  const onShelf = async () => Object.fromEntries((await sql('select data, stock from products where id in (select value from json_each(?))', [JSON.stringify(ids)])).map(asProduct).map((p) => [p.id, p]))
  const byId = await onShelf()
  if (ids.some((id) => !Object.hasOwn(byId, id) || !byId[id].active)) throw new Stop(409, 'Something on your bill is no longer sold. We updated the bill; please check it.', 'changed')
  const items = ids.map((id) => { const p = byId[id]; return { id, q: cart[id], name: p.name, brand: p.brand, size: p.size, price: p.price, mrp: p.mrp } })
  const t = totals(cart, mode, !!b.bag, byId)
  if (t.grand !== b.expected) throw new Stop(409, `Prices changed while you were shopping. The total is now ₹${t.grand}. Please check and place the order again.`, 'changed')

  const now = Date.now()
  const order = { id: newOrderId(), key: b.key, createdAt: now, mode, pay: b.pay, when: text(b.when, 60) || 'now', bag: !!b.bag, area: area || AREAS[0], customer, items, totals: t }
  try { // all together: the database refuses the whole order if any stock would go below zero
    await batch([
      ['insert into orders (id, key, created_at, data) values (?, ?, ?, ?)', [order.id, order.key, now, JSON.stringify(order)]],
      moveStock(items, -1),
      ...(isUpi(b.pay) ? [['insert into proofs values (?, ?, ?)', [order.id, now, base64(b.proof)]]] : []),
      BUMP,
    ])
  } catch (e) {
    if (/orders\.key/.test(e.message)) return json({ order: await byKey(b.key) }) // it arrived twice at the same moment; the first one counts
    if (!/CHECK constraint/.test(e.message)) throw e
    const left = await onShelf()
    const short = items.filter((it) => !(left[it.id]?.stock >= it.q)).map((x) => x.name).join(', ') || 'something on your bill'
    throw new Stop(409, `Not enough left of ${short}. We updated your bill; please check it.`, 'changed')
  }
  return json({ order: { ...order, stage: 0, paid: false, cancelled: false } })
}

const forStaff = (r) => { const { key, ...o } = asOrder(r); return o }

async function listOrders(seen) {
  const [v] = await sql(`select n from meta where k = 'version'`)
  const version = String(v?.n ?? 0)
  if (seen === version) return json({ same: true })
  return json({ version, orders: (await sql(`${ORDER} where created_at > ? order by created_at desc`, [Date.now() - 8 * DAY])).map(forStaff) })
}

async function changeOrder(b) {
  const id = text(b.id, 30)
  const find = async () => (await sql(`${ORDER} where id = ?`, [id]))[0]
  const o = asOrder(await find())
  if (!o) throw new Stop(404, 'Order not found.')
  if (o.cancelled) throw new Stop(409, 'This order was cancelled.')

  // each change checks the order again as it writes, so two people tapping at once can't both win
  let change
  if (b.cancel) {
    if (o.stage >= 3) throw new Stop(409, 'This order is already finished.')
    const open = 'cancelled = 0 and stage < 3'
    change = [
      moveStock(o.items, 1, `exists (select 1 from orders where id = ? and ${open})`, [id]),
      [`update orders set cancelled = 1 where id = ? and ${open}`, [id]],
    ]
  } else if (typeof b.paid === 'boolean') {
    change = [['update orders set paid = ? where id = ? and cancelled = 0', [+b.paid, id]]]
  } else {
    if (![1, 2, 3].includes(b.stage)) throw new Stop(400, 'Unknown step.')
    if (isUpi(o.pay) && !o.paid) throw new Stop(409, 'Check the payment first.')
    change = [['update orders set stage = ? where id = ? and cancelled = 0 and paid >= ?', [b.stage, id, +isUpi(o.pay)]]]
  }
  const changed = await batch([...change, BUMP])
  if (!changed[change.length - 1]) throw new Stop(409, 'Someone else just changed this order. Please look again.')
  return json({ order: forStaff(await find()) })
}

async function proof(id) {
  const [row] = await sql('select data from proofs where order_id = ?', [text(id, 30)])
  return json({ url: row ? `data:image/jpeg;base64,${row.data}` : null })
}

/* ---------------- router ---------------- */
export async function handle(req, ctx) {
  ({ sql, batch } = ctx.db)
  password = ctx.password
  try {
    const q = new URL(req.url, 'http://local').searchParams
    const act = `${req.method} ${q.get('do')}`
    await setup(ctx.db)
    const body = async () => {
      if (Number(req.headers.get('content-length') || 0) > 3_000_000) throw new Stop(413, 'That picture is too large.')
      const b = await req.json().catch(() => null)
      if (!b || typeof b !== 'object') throw new Stop(400, 'Bad request.')
      return b
    }
    switch (act) {
      case 'GET products': {
        const [list, open] = await Promise.all([products(), takingOrders()])
        return json({ products: list, open })
      }
      case 'GET photo': return await photo(q.get('id'))
      case 'POST order': return await placeOrder(ctx.ip, await body())
      case 'GET order': { const o = await byKey(q.get('key')); if (!o) throw new Stop(404, 'Order not found.'); return json({ order: o }) }
      case 'POST login': return await login(ctx.ip, await body())
    }
    staffOnly(req)
    switch (act) {
      case 'GET orders': return await listOrders(q.get('v'))
      case 'POST order-change': return await changeOrder(await body())
      case 'GET proof': return await proof(q.get('id'))
      case 'POST product': return await changeProduct(await body())
      case 'POST open': {
        await sql(`insert into meta values ('open', ?) on conflict (k) do update set n = excluded.n`, [(await body()).open === true ? 1 : 0])
        return json({ ok: true })
      }
    }
    throw new Stop(404, 'Not found.')
  } catch (e) {
    if (!(e instanceof Stop)) console.error(e)
    return Response.json({ error: e instanceof Stop ? e.message : 'The shop system had a problem. Please try again, or call the shop.', code: e.code }, { status: e.status || 500, headers: { 'Cache-Control': 'no-store' } })
  }
}
