// Bill maths, shared by the site and the server so both always agree.
import { RULES } from './data.js'

export function totals(cart, mode = 'deliver', bag = false, BY_ID = {}) {
  let items = 0, mrp = 0, count = 0
  for (const [id, q] of Object.entries(cart)) {
    const p = BY_ID[id]; if (!p) continue
    items += p.price * q; mrp += p.mrp * q; count += q
  }
  const bigBill = items >= RULES.bigBillOver ? RULES.bigBillOff : 0
  const delivery = mode === 'pickup' || items === 0 || items >= RULES.freeOver ? 0 : RULES.delivery
  const bagFee = bag && count ? RULES.bag : 0
  return { items, mrp, count, saved: mrp - items + bigBill, bigBill, delivery, bagFee, grand: items - bigBill + delivery + bagFee }
}
