import React, { useMemo, useState } from 'react'
import { AISLES, STORE, inr } from './data.js'
import { payLabel, isUpi } from './order.js'
import Pack, { mix } from './Pack.jsx'
import Art, { slugOf, fileToSmallDataUrl, photoKind } from './Art.jsx'
import {
  useCat, useOrders, useNow, STAGES, LOW_STOCK, dayTime,
  adjustStock, updateProduct, addProduct, deleteProduct, discardDraft, hasUnpublished, catalogFile, clearShopOrders,
} from './store.js'

const AISLE = Object.fromEntries(AISLES.map((a) => [a.id, a]))
const PACKS = ['pouch', 'bottle', 'jar', 'box', 'tin', 'sack', 'can', 'bar', 'tube', 'sticks', 'tray', 'pan', 'kadai', 'tawa', 'cooker', 'tumblers', 'rings']
const SWATCHES = ['#2f6db5', '#1f8a4c', '#c62a1d', '#e5a91a', '#7a2e1f', '#1e4a30', '#d64a2a', '#6c3fa0', '#d75a92', '#9aa1a8', '#3d2a1e', '#e9e1cf']
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` }
const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }

/* ------------------------------------------------------------ overview */
function Kpi({ label, value, sub }) {
  return (
    <div className="kpi">
      <p className="eyebrow">{label}</p>
      <p className="kpi-v tnum">{value}</p>
      {sub && <p className="kpi-s">{sub}</p>}
    </div>
  )
}

function RevenueChart({ orders, now }) {
  const [hover, setHover] = useState(null)
  const days = useMemo(() => {
    const out = []
    for (let i = 6; i >= 0; i--) {
      const t = startOfDay(now) - i * 864e5
      const os = orders.filter((o) => dayKey(o.createdAt) === dayKey(t))
      out.push({ t, rev: os.reduce((s, o) => s + o.totals.grand, 0), n: os.length })
    }
    return out
  }, [orders, now])
  const max = Math.max(1000, ...days.map((d) => d.rev))
  const step = max > 8000 ? 5000 : max > 4000 ? 2000 : 1000
  const top = Math.ceil(max / step) * step
  const ticks = [0, top / 2, top]

  return (
    <figure className="chart">
      <figcaption>
        <h3>Sales, last 7 days</h3>
        <p className="muted">Bill totals by day, including delivery</p>
      </figcaption>
      <div className="vbars" onMouseLeave={() => setHover(null)}>
        <div className="vb-grid" aria-hidden="true">
          {ticks.slice().reverse().map((v) => <div key={v}><span className="tnum">{v ? `₹${(v / 1000).toLocaleString('en-IN')}k` : '₹0'}</span></div>)}
        </div>
        <div className="vb-plot">
          {days.map((d, i) => {
            const label = new Date(d.t).toLocaleDateString('en-IN', { weekday: 'short' })
            const today = i === 6
            return (
              <button
                type="button" key={d.t} className={`vb ${hover === i ? 'on' : ''}`}
                onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
                aria-label={`${label}: ${inr(d.rev)} from ${d.n} orders`}
              >
                <span className="vb-bar" style={{ height: `${(d.rev / top) * 100}%` }} />
                <span className={`vb-x ${today ? 'today' : ''}`}>{today ? 'Today' : label}</span>
                {hover === i && (
                  <span className="tip" role="presentation">
                    <b>{new Date(d.t).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</b>
                    <span className="tnum">{inr(d.rev)} · {d.n} {d.n === 1 ? 'order' : 'orders'}</span>
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </figure>
  )
}

function TopSellers({ orders, byId }) {
  const rows = useMemo(() => {
    const m = {}
    orders.forEach((o) => o.items.forEach((it) => {
      m[it.id] = m[it.id] || { id: it.id, name: it.name, brand: it.brand, units: 0, rev: 0 }
      m[it.id].units += it.q; m[it.id].rev += it.q * it.price
    }))
    return Object.values(m).sort((a, b) => b.units - a.units || b.rev - a.rev).slice(0, 7)
  }, [orders])
  const max = Math.max(1, ...rows.map((r) => r.units))
  return (
    <figure className="chart">
      <figcaption>
        <h3>Best sellers</h3>
        <p className="muted">Units sold in the selected period</p>
      </figcaption>
      {rows.length === 0 ? <p className="muted pad">No sales in this period yet.</p> : (
        <ol className="hbars">
          {rows.map((r) => (
            <li key={r.id}>
              <div className="hb-l">
                <span>{r.name} <small>{r.brand}</small></span>
                <span className="tnum">{r.units} sold · {inr(r.rev)}</span>
              </div>
              <div className="hb-track"><span className="hb-bar" style={{ width: `${(r.units / max) * 100}%` }} /></div>
              {byId[r.id] && byId[r.id].stock <= LOW_STOCK && <p className="hb-warn">{byId[r.id].stock} left on the shelf</p>}
            </li>
          ))}
        </ol>
      )}
    </figure>
  )
}

function Overview({ orders, list, byId, go }) {
  const now = useNow(5000)
  const [range, setRange] = useState('today')
  const from = range === 'today' ? startOfDay(now) : startOfDay(now) - 6 * 864e5
  const inRange = orders.filter((o) => o.createdAt >= from)
  const rev = inRange.reduce((s, o) => s + o.totals.grand, 0)
  const units = inRange.reduce((s, o) => s + o.items.reduce((a, it) => a + it.q, 0), 0)
  const live = orders.filter((o) => o.stage < 3).length
  const low = list.filter((p) => p.active && p.stock > 0 && p.stock <= LOW_STOCK)
  const out = list.filter((p) => p.active && p.stock <= 0)
  const shelf = list.reduce((s, p) => s + p.price * Math.max(0, p.stock), 0)

  return (
    <>
      <div className="adm-row">
        <div className="seg small" role="radiogroup" aria-label="Period">
          {[['today', 'Today'], ['week', 'Last 7 days']].map(([v, l]) => (
            <button type="button" key={v} role="radio" aria-checked={range === v} className={range === v ? 'on' : ''} onClick={() => setRange(v)}>{l}</button>
          ))}
        </div>
      </div>

      <div className="kpis">
        <Kpi label="Sales" value={inr(rev)} sub={`${inRange.length} ${inRange.length === 1 ? 'bill' : 'bills'}`} />
        <Kpi label="Items sold" value={units.toLocaleString('en-IN')} sub={inRange.length ? `${(units / inRange.length).toFixed(1)} per bill` : '—'} />
        <Kpi label="Average bill" value={inRange.length ? inr(rev / inRange.length) : '—'} sub={live ? `${live} order${live > 1 ? 's' : ''} being packed now` : 'No live orders'} />
        <Kpi label="Shelf value" value={inr(shelf)} sub={`${list.filter((p) => p.active).length} products on sale`} />
      </div>

      <div className="adm-grid">
        <RevenueChart orders={orders} now={now} />
        <TopSellers orders={inRange} byId={byId} />
      </div>

      <div className="adm-grid">
        <section className="panel">
          <header className="panel-h">
            <h3>Restock soon</h3>
            <button type="button" className="link" onClick={() => go('stock', 'low')}>See all stock →</button>
          </header>
          {low.length + out.length === 0 ? <p className="muted pad">Every shelf is well stocked.</p> : (
            <ul className="restock">
              {[...out, ...low].slice(0, 8).map((p) => (
                <li key={p.id}>
                  <Art p={p} className="thumb" />
                  <div><b>{p.name}</b><small>{p.brand} · {p.size}</small></div>
                  <span className={`chip ${p.stock <= 0 ? 'out' : 'low'}`}>{p.stock <= 0 ? 'Out' : `${p.stock} left`}</span>
                  <button type="button" className="btn-line sm" onClick={() => adjustStock(p.id, 12)}>+12</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <header className="panel-h">
            <h3>Recent orders</h3>
            <a className="link" href="#/counter">Open counter screen →</a>
          </header>
          {orders.length === 0 ? <p className="muted pad">No orders yet. Open the link at the end of a WhatsApp order on this device to add it.</p> : (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Order</th><th>Time</th><th>Customer</th><th className="rt">Items</th><th className="rt">Total</th><th>Payment</th><th>Status</th></tr></thead>
                <tbody>
                  {orders.slice(0, 8).map((o) => {
                    const s = o.stage
                    return (
                      <tr key={o.id}>
                        <td className="mono">{o.id}</td>
                        <td className="tnum">{dayTime(o.createdAt)}</td>
                        <td>{o.customer.name}</td>
                        <td className="rt tnum">{o.items.reduce((a, it) => a + it.q, 0)}</td>
                        <td className="rt tnum">{inr(o.totals.grand)}</td>
                        <td>{payLabel(o.pay, o.mode)}{isUpi(o.pay) && !o.paid && <> <span className="chip low">Check</span></>}</td>
                        <td><span className={`chip ${s >= 3 ? 'ok' : 'live'}`}>{STAGES[o.mode][s]}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

/* ------------------------------------------------------------ stock */
function NumCell({ value, onCommit, label, min = 0 }) {
  const [v, setV] = useState(String(value))
  const [focus, setFocus] = useState(false)
  const shown = focus ? v : String(value)
  const commit = () => {
    setFocus(false)
    const n = Math.round(Number(v))
    if (Number.isFinite(n) && n >= min && n !== value) onCommit(n)
  }
  return (
    <input
      className="num tnum" inputMode="numeric" aria-label={label} value={shown}
      onFocus={() => { setV(String(value)); setFocus(true) }}
      onChange={(e) => setV(e.target.value.replace(/[^\d]/g, ''))}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setV(String(value)); setFocus(false); e.currentTarget.blur() } }}
    />
  )
}

function Stock({ list, filter, setFilter, onEdit }) {
  const [q, setQ] = useState('')
  const [aisle, setAisle] = useState('all')
  const query = q.trim().toLowerCase()
  const rows = list.filter((p) =>
    (aisle === 'all' || p.aisle === aisle) &&
    (!query || [p.name, p.brand, p.ta || ''].some((s) => s.toLowerCase().includes(query))) &&
    (filter === 'all' || (filter === 'low' && p.stock > 0 && p.stock <= LOW_STOCK) || (filter === 'out' && p.stock <= 0) || (filter === 'hidden' && !p.active)))
  const count = (f) => list.filter((p) => (f === 'low' ? p.stock > 0 && p.stock <= LOW_STOCK : f === 'out' ? p.stock <= 0 : !p.active)).length

  return (
    <>
      <div className="adm-row wrap">
        <div className="seg small" role="radiogroup" aria-label="Filter stock">
          {[['all', `All ${list.length}`], ['low', `Low ${count('low')}`], ['out', `Out ${count('out')}`], ['hidden', `Hidden ${count('hidden')}`]].map(([v, l]) => (
            <button type="button" key={v} role="radio" aria-checked={filter === v} className={filter === v ? 'on' : ''} onClick={() => setFilter(v)}>{l}</button>
          ))}
        </div>
        <input className="adm-search" type="search" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        <select className="adm-select" value={aisle} onChange={(e) => setAisle(e.target.value)} aria-label="Aisle">
          <option value="all">All aisles</option>
          {AISLES.map((a) => <option key={a.id} value={a.id}>{a.no} · {a.name}</option>)}
        </select>
      </div>

      <div className="tbl-wrap panel flush">
        <table className="tbl stock-tbl">
          <thead>
            <tr><th>Product</th><th>Aisle</th><th className="rt">MRP</th><th className="rt">Price</th><th>Stock</th><th>On shop</th><th /></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan="7" className="muted pad">Nothing matches these filters.</td></tr>}
            {rows.map((p) => (
              <tr key={p.id} className={!p.active ? 'off' : ''}>
                <td>
                  <div className="prod">
                    <Art p={p} className="thumb" />
                    <div><b>{p.name}</b><small>{p.brand} · {p.size}</small></div>
                  </div>
                </td>
                <td className="mono">{AISLE[p.aisle]?.no}</td>
                <td className="rt"><NumCell value={p.mrp} min={1} label={`MRP of ${p.name}`} onCommit={(n) => updateProduct(p.id, { mrp: n, price: Math.min(p.price, n) })} /></td>
                <td className="rt"><NumCell value={p.price} min={1} label={`Price of ${p.name}`} onCommit={(n) => updateProduct(p.id, { price: n, mrp: Math.max(n, p.mrp) })} /></td>
                <td>
                  <div className="qty-ctl">
                    <button type="button" onClick={() => adjustStock(p.id, -1)} disabled={p.stock <= 0} aria-label={`One less ${p.name}`}>−</button>
                    <NumCell value={p.stock} label={`Stock of ${p.name}`} onCommit={(n) => updateProduct(p.id, { stock: n })} />
                    <button type="button" onClick={() => adjustStock(p.id, 1)} aria-label={`One more ${p.name}`}>+</button>
                    <button type="button" className="plus10" onClick={() => adjustStock(p.id, 10)}>+10</button>
                    <span className={`chip ${p.stock <= 0 ? 'out' : p.stock <= LOW_STOCK ? 'low' : 'ok'}`}>{p.stock <= 0 ? 'Out' : p.stock <= LOW_STOCK ? 'Low' : 'OK'}</span>
                  </div>
                </td>
                <td>
                  <label className="switch">
                    <input type="checkbox" checked={p.active} onChange={(e) => updateProduct(p.id, { active: e.target.checked })} />
                    <span aria-hidden="true" />
                    <span className="sr-only">Show {p.name} on the shop</span>
                  </label>
                </td>
                <td className="rt"><button type="button" className="link" onClick={() => onEdit(p.id)}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small-note">Press Enter or tap outside to save a number. A price above the MRP raises the MRP to match. Stock drops on its own when you add a WhatsApp order to the counter screen. Customers see changes after you publish.</p>
    </>
  )
}

/* ------------------------------------------------------------ add / edit */
const BLANK = { name: '', brand: '', aisle: 'fresh', size: '', mrp: '', price: '', stock: '24', tag: '', ta: '', pack: 'pouch', color: '#2f6db5', image: '' }

function ProductForm({ editing, byId, done }) {
  const src = editing && byId[editing]
  const [f, setF] = useState(() => src ? { ...src, mrp: String(src.mrp), price: String(src.price), stock: String(src.stock), tag: src.tag || '', ta: src.ta || '', image: src.image || '' } : BLANK)
  const [tried, setTried] = useState(false)
  const [saved, setSaved] = useState('')
  const [photoErr, setPhotoErr] = useState('')
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const mrp = Number(f.mrp), price = Number(f.price), stock = Number(f.stock)
  const err = {
    name: !f.name.trim() && 'Add the product name',
    brand: !f.brand.trim() && 'Add a brand (or “Jai Select” for loose items)',
    size: !f.size.trim() && 'Add a pack size, like 500 g or 1 L',
    mrp: !(mrp > 0) && 'MRP must be more than ₹0',
    price: (!(price > 0) && 'Price must be more than ₹0') || (price > mrp && 'Price can’t be above MRP'),
    stock: !(Number.isInteger(stock) && stock >= 0) && 'Stock must be a whole number',
  }
  const ok = !Object.values(err).some(Boolean)
  const preview = { ...f, id: 'preview', name: f.name || 'Product name', brand: f.brand || 'Brand', size: f.size || 'Size', mrp: mrp || 0, price: price || 0, stock: Number.isFinite(stock) ? stock : 0 }

  const submit = (e) => {
    e.preventDefault()
    setTried(true)
    if (!ok) return
    const data = { name: f.name.trim(), brand: f.brand.trim(), aisle: f.aisle, size: f.size.trim(), mrp, price, stock, tag: f.tag.trim() || null, ta: f.ta.trim(), pack: f.pack, color: f.color, image: f.image || '' }
    const full = 'The browser is out of space for photos. Remove a few uploaded photos and try again.'
    if (src) {
      if (updateProduct(src.id, data) === false) return setSaved(full)
      setSaved(`Saved changes to ${data.name}.`)
    } else {
      if (!addProduct(data)) return setSaved(full)
      setSaved(`${data.name} is now on the shelf in aisle ${AISLE[data.aisle].no}.`); setF({ ...BLANK, aisle: f.aisle }); setTried(false)
    }
  }
  const Field = ({ k, label, hint, ...rest }) => (
    <label className={`fld ${tried && err[k] ? 'bad' : ''}`}>
      <span>{label}</span>
      <input value={f[k]} onChange={set(k)} aria-invalid={tried && !!err[k]} {...rest} />
      {tried && err[k] ? <em>{err[k]}</em> : hint ? <small>{hint}</small> : null}
    </label>
  )

  return (
    <form className="pform" onSubmit={submit} noValidate>
      <div className="pform-main panel">
        <header className="panel-h">
          <h3>{src ? `Edit ${src.name}` : 'Add a product'}</h3>
          {src && <button type="button" className="link" onClick={() => done()}>← Back to stock</button>}
        </header>
        <div className="pform-body">
          <div className="two">
            {Field({ k: 'name', label: 'Product name', placeholder: 'Filter coffee powder' })}
            {Field({ k: 'brand', label: 'Brand', placeholder: "Narasu's" })}
          </div>
          <div className="two">
            <label className="fld">
              <span>Aisle</span>
              <select value={f.aisle} onChange={set('aisle')}>
                {AISLES.map((a) => <option key={a.id} value={a.id}>{a.no} · {a.name}</option>)}
              </select>
            </label>
            {Field({ k: 'size', label: 'Pack size', placeholder: '500 g' })}
          </div>
          <div className="three">
            {Field({ k: 'mrp', label: 'MRP (₹)', inputMode: 'numeric' })}
            {Field({ k: 'price', label: 'Selling price (₹)', inputMode: 'numeric', hint: mrp > price && price > 0 ? `Customer saves ${inr(mrp - price)}` : '' })}
            {Field({ k: 'stock', label: 'Stock on hand', inputMode: 'numeric' })}
          </div>
          <div className="two">
            {Field({ k: 'ta', label: 'Tamil name (for search)', placeholder: 'காபி', lang: 'ta' })}
            {Field({ k: 'tag', label: 'Badge (optional)', placeholder: 'Bestseller, Made here…' })}
          </div>

          <fieldset>
            <legend>Product photo</legend>
            <div className="photo-row">
              <div className="photo-box">
                {f.image ? <img src={f.image} alt="" /> : <span className="muted">No photo</span>}
              </div>
              <div className="photo-ctl">
                <label className="btn-line file">
                  <input type="file" accept="image/*" onChange={async (e) => {
                    const file = e.target.files?.[0]; e.target.value = ''
                    if (!file) return
                    setPhotoErr('')
                    try { const url = await fileToSmallDataUrl(file); setF((s) => ({ ...s, image: url })) } catch (x) { setPhotoErr(x.message) }
                  }} />
                  {f.image ? 'Change photo' : 'Upload photo'}
                </label>
                {f.image && <button type="button" className="link" onClick={() => setF((s) => ({ ...s, image: '' }))}>Remove photo</button>}
                {photoErr && <em className="err">{photoErr}</em>}
                <p className="muted small">
                  Customers see the photo after you publish. For many photos, save each one in the project as{' '}
                  <code>src/assets/products/{slugOf({ brand: f.brand || 'brand', name: f.name || 'name' })}.jpg</code>{' '}
                  instead. Without a photo, the drawn pack below is used.
                </p>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>Pack drawing</legend>
            <div className="pack-pick">
              {PACKS.map((k) => (
                <button type="button" key={k} className={f.pack === k ? 'on' : ''} onClick={() => setF((s) => ({ ...s, pack: k }))} aria-label={`${k} shape`} aria-pressed={f.pack === k}>
                  <Pack p={{ ...preview, pack: k, brand: '' }} />
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Pack colour</legend>
            <div className="swatches">
              {SWATCHES.map((c) => (
                <button type="button" key={c} style={{ background: c }} className={f.color === c ? 'on' : ''} onClick={() => setF((s) => ({ ...s, color: c }))} aria-label={`Colour ${c}`} aria-pressed={f.color === c} />
              ))}
              <label className="custom-color">
                <input type="color" value={f.color} onChange={set('color')} />
                <span>Custom</span>
              </label>
            </div>
          </fieldset>
        </div>
        <footer className="pform-foot">
          {saved ? <p className="saved" role="status">{saved}</p> : <span />}
          <div className="pform-actions">
            {src && (
              <button type="button" className="btn-line danger" onClick={() => { if (confirm(`Remove ${src.name} from the catalog? Past orders keep their record.`)) { deleteProduct(src.id); done() } }}>
                Remove product
              </button>
            )}
            <button type="submit" className="cta">{src ? 'Save changes' : 'Add to shelf'}</button>
          </div>
        </footer>
      </div>

      <aside className="pform-preview">
        <p className="eyebrow">How customers see it</p>
        <article className="item">
          <div className={`shelf ${photoKind(preview) ? `ph-${photoKind(preview)}` : ''}`} style={{ '--tint': mix(f.color, '#f3f2ef', 0.86) }}>
            {f.tag && <span className="flag">{f.tag}</span>}
            <Art key={f.image || 'none'} p={preview} className="pack" />
            <div className="shelf-edge" />
            <div className="sticker"><span className="tnum">{inr(preview.price)}</span>{preview.mrp > preview.price && <s className="tnum">{inr(preview.mrp)}</s>}</div>
          </div>
          <div className="item-body">
            <p className="brand">{preview.brand}</p>
            <h3>{preview.name}</h3>
            <p className="size">{preview.size}{preview.mrp > preview.price && preview.price > 0 && <span className="save"> · save {inr(preview.mrp - preview.price)}</span>}</p>
            <p className={`stock ${preview.stock <= 0 ? 'out' : preview.stock <= LOW_STOCK ? 'low' : ''}`}>
              {preview.stock <= 0 ? 'Out of stock. Back soon' : preview.stock <= LOW_STOCK ? `Only ${preview.stock} left` : `${preview.stock} on the shelf`}
            </p>
            <div className="add-slot"><button type="button" className="add" tabIndex={-1}>Add <span aria-hidden="true">+</span></button></div>
          </div>
        </article>
      </aside>
    </form>
  )
}

/* ------------------------------------------------------------ publish */
function Publish({ list }) {
  if (!hasUnpublished(list)) return null
  const download = () => {
    const url = URL.createObjectURL(new Blob([catalogFile(list)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url; a.download = 'catalog.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <section className="publish">
      <div>
        <b>Customers can’t see your latest changes yet</b>
        <p>Download the catalog file, then upload it to the <code>src</code> folder on GitHub in place of the old <code>catalog.json</code>. The website updates in a minute or two.</p>
      </div>
      <div className="publish-act">
        <button type="button" className="btn-line solid" onClick={download}>Download catalog file</button>
        <button type="button" className="link" onClick={() => { if (confirm('Drop every change made on this device and go back to what customers see now?')) discardDraft() }}>Discard changes</button>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ page */
export default function Admin() {
  const { list, byId } = useCat()
  const orders = useOrders()
  const [tab, setTab] = useState('overview')
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const go = (t, f) => { setTab(t); if (f) setFilter(f); setEditing(null); window.scrollTo(0, 0) }

  return (
    <div className="admin">
      <header className="track-top">
        <a href="#/" className="back">← Shop</a>
        <p className="mini-board"><b>Jai Home Needs</b> <span>Admin</span></p>
        <a href="#/counter" className="call">Orders</a>
      </header>

      <nav className="adm-tabs" aria-label="Admin sections">
        {[['overview', 'Sales overview'], ['stock', 'Stock & prices'], ['add', editing ? 'Edit product' : 'Add product']].map(([v, l]) => (
          <button type="button" key={v} className={tab === v ? 'on' : ''} aria-current={tab === v ? 'page' : undefined} onClick={() => tab !== v && go(v)}>{l}</button>
        ))}
      </nav>

      <Publish list={list} />

      {tab === 'overview' && <Overview orders={orders} list={list} byId={byId} go={go} />}
      {tab === 'stock' && <Stock list={list} filter={filter} setFilter={setFilter} onEdit={(id) => { setEditing(id); setTab('add'); window.scrollTo(0, 0) }} />}
      {tab === 'add' && <ProductForm key={editing || 'new'} editing={editing} byId={byId} done={() => go('stock')} />}

      <footer className="adm-foot">
        <p>{STORE.name} · {STORE.address} · {STORE.phone}</p>
        <div>
          <button type="button" className="link" onClick={() => { if (confirm('Delete all orders and sales history on this device? This can’t be undone.')) clearShopOrders() }}>Clear orders</button>
        </div>
      </footer>
    </div>
  )
}
