// How an order travels from the customer to the shop without a server:
// a WhatsApp message the staff can read, ending in a link that adds the same order to the counter screen.
import { AREAS, STORE, inr } from './data.js'
import { totals } from './Bill.jsx'

export const isUpi = (pay) => pay === 'upi-scan' || pay === 'upi-id'
export const payLabel = (pay, mode) => ({
  'upi-scan': 'UPI scan', 'upi-id': 'UPI ID', card: 'Card at counter',
}[pay] || (mode === 'pickup' ? 'Cash at counter' : 'Cash on delivery'))

/** e.g. JHN2612-K7QF: day + month, then four letters that can't be misread */
export function newOrderId(d = new Date()) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const r = crypto.getRandomValues(new Uint8Array(4))
  const two = (n) => String(n).padStart(2, '0')
  return `JHN${two(d.getDate())}${two(d.getMonth() + 1)}-${[...r].map((n) => abc[n % 32]).join('')}`
}

const toCode = (v) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(v)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromCode = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))))

const shopLink = (o) => {
  const c = o.customer
  return `${window.location.origin}${window.location.pathname}#/counter/add/${toCode([
    o.id, o.createdAt, o.mode, o.pay, o.when, o.area.id, o.bag ? 1 : 0, o.totals.grand,
    [c.name, c.phone, c.door, c.street, c.landmark, c.note], o.items.map((it) => [it.id, it.q]),
  ])}`
}

/** Rebuild an order from a link. Prices come from the shop's own catalog, never from the link. Null if it isn't a valid order. */
export function readShopLink(code, byId) {
  try {
    const [id, createdAt, mode, pay, when, areaId, bag, claimed, who, lines] = fromCode(code)
    const text = (v, max = 120) => String(v ?? '').slice(0, max)
    const cart = {}
    let unknown = 0
    for (const [pid, q] of lines) {
      if (!Number.isInteger(q) || q < 1 || q > 20) return null
      if (byId[pid]) cart[pid] = q; else unknown++
    }
    const [name, phone, door, street, landmark, note] = who.map((v) => text(v, 200))
    if (!/^JHN[\w-]{4,12}$/.test(id) || !Number.isFinite(createdAt) || !/^\d{10}$/.test(phone) || !Object.keys(cart).length) return null
    if (!['deliver', 'pickup'].includes(mode) || !['upi-scan', 'upi-id', 'cash', 'card'].includes(pay)) return null
    const t = totals(cart, mode, !!bag, byId)
    return {
      id, createdAt, mode, pay, when: text(when, 60), bag: !!bag, stage: 0, paid: false,
      area: AREAS.find((a) => a.id === areaId) || AREAS[0],
      customer: { name, phone, door, street, landmark, note },
      items: linesOf(cart, byId), totals: t, claimed: Number(claimed) || 0, unknown,
    }
  } catch { return null }
}

export const linesOf = (cart, byId) => Object.entries(cart).filter(([id]) => byId[id]).map(([id, q]) => {
  const p = byId[id]
  return { id, q, name: p.name, brand: p.brand, size: p.size, price: p.price, mrp: p.mrp }
})

export function whatsappUrl(o) {
  const c = o.customer
  const text = [
    `*New order ${o.id}*`,
    `${c.name}, ${c.phone}`,
    o.mode === 'pickup' ? 'Pick up at the counter' : `Deliver to: ${c.door}, ${c.street}, ${o.area.name}${c.landmark ? ` (near ${c.landmark})` : ''}`,
    `When: ${o.when === 'now' ? 'as soon as possible' : o.when}`,
    '',
    ...o.items.map((it) => `${it.q} x ${it.brand} ${it.name}, ${it.size} = ${inr(it.q * it.price)}`),
    '',
    ...(o.totals.bigBill ? [`Offer: -${inr(o.totals.bigBill)}`] : []),
    ...(o.totals.delivery ? [`Delivery: ${inr(o.totals.delivery)}`] : []),
    ...(o.bag ? [`Cloth bag: ${inr(o.totals.bagFee)}`] : []),
    `*Total: ${inr(o.totals.grand)}*`,
    `Payment: ${payLabel(o.pay, o.mode)}${isUpi(o.pay) ? '. Screenshot to follow in this chat.' : ''}`,
    ...(c.note ? [`Note: ${c.note}`] : []),
    '',
    `For the shop, add to counter screen: ${shopLink(o)}`,
  ].join('\n')
  return `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(text)}`
}

/** the shop's reply to a customer, matching where the order is */
export function replyUrl(o) {
  const line = o.mode === 'pickup'
    ? ['We have your order.', 'We are packing your order.', 'Your order is ready at the counter.', 'Thank you for shopping with us.']
    : ['We have your order.', 'Your order is packed.', 'Your order is on the way.', 'Your order is delivered. Thank you.']
  return `https://wa.me/91${o.customer.phone}?text=${encodeURIComponent(`${STORE.name}, order ${o.id}: ${line[o.stage]}`)}`
}
