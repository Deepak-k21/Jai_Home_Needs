// The shop's tables in Cloudflare D1 (SQLite), and small helpers to use them.
import { START } from './catalog.js'

const TABLES = [
  `create table if not exists products (id text primary key, pos integer not null, data text not null, stock integer not null default 0 check (stock >= 0))`,
  `create table if not exists photos (id text primary key references products on delete cascade, data text not null)`,
  `create table if not exists orders (id text primary key, key text not null unique, created_at integer not null, stage integer not null default 0, paid integer not null default 0, cancelled integer not null default 0, data text not null)`,
  `create index if not exists orders_created on orders (created_at)`,
  `create table if not exists proofs (order_id text primary key references orders on delete cascade, created_at integer not null, data text not null)`,
  `create table if not exists limits (k text primary key, n integer not null, until integer not null)`,
  `create table if not exists meta (k text primary key, n integer not null)`,
]
const DAY = 86400000

export function openDb(d1) {
  const st = (text, values = []) => d1.prepare(text).bind(...values)
  return {
    /** one statement; returns its rows */
    sql: async (text, values) => (await st(text, values).all()).results,
    /** several [text, values] together: if one fails, none of them happened. Returns rows changed by each. */
    batch: async (list) => (await d1.batch(list.map(([t, v]) => st(t, v)))).map((r) => r.meta.changes),
  }
}

let checked = 0
/** first use ever: make the tables and put the starting products in. Once a day: delete what is too old to keep. */
export async function setup({ sql, batch }) {
  const now = Date.now()
  if (now - checked < DAY / 24) return
  const tidied = await sql(`select n from meta where k = 'tidied'`).catch((e) => { if (/no such table/.test(e.message)) return null; throw e })
  if (!tidied) {
    await batch([...TABLES.map((t) => [t]),
      [`insert into products (id, pos, data, stock)
        select json_extract(value, '$.id'), key, json_remove(value, '$.stock'), json_extract(value, '$.stock') from json_each(?)
        where not exists (select 1 from meta where k = 'seeded')`, [JSON.stringify(START)]],
      [`insert into meta values ('seeded', 1) on conflict do nothing`]])
  }
  if (now - (tidied?.[0]?.n || 0) > DAY) {
    await batch([
      ['delete from proofs where created_at < ?', [now - 30 * DAY]],
      ['delete from orders where created_at < ?', [now - 365 * DAY]],
      ['delete from limits where until < ?', [now]],
      [`insert into meta values ('tidied', ?) on conflict (k) do update set n = excluded.n`, [now]],
    ])
  }
  checked = now
}
