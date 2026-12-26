// Postgres (Supabase). Vercel adds POSTGRES_URL when the database is connected to the project.
import pg from 'pg'
import { attachDatabasePool } from '@vercel/functions'
import { SUPABASE_CA } from './supabase-ca.js'
import { START } from './catalog.js'

const name = Object.keys(process.env).find((k) => /(^|_)POSTGRES_URL$/.test(k) && process.env[k])
const address = name && process.env[name]

export const hasDb = () => !!address || !!globalThis.__localDb

let pool
function open() {
  const url = new URL(address)
  const local = ['localhost', '127.0.0.1'].includes(url.hostname)
  url.search = '' // sslmode in the address would override the certificate check below
  pool = new pg.Pool({ connectionString: url.href, ssl: local ? false : { ca: SUPABASE_CA }, max: 2, idleTimeoutMillis: 1000, connectionTimeoutMillis: 8000 })
  pool.on('error', (e) => console.error('Database connection:', e.message))
  attachDatabasePool(pool)
  return pool
}

/* The tables live in their own schema, "shop". Supabase's public web API only shows the "public" one,
   so names, phones and addresses can be reached only through this server. */
const SETUP = `
begin;
select pg_advisory_xact_lock(7205101);
create schema if not exists shop;
create table if not exists shop.products (id text primary key, pos bigint not null, data jsonb not null, stock int not null default 0 check (stock >= 0));
create table if not exists shop.photos (id text primary key references shop.products on delete cascade, data bytea not null);
create table if not exists shop.orders (id text primary key, key text not null unique, created_at timestamptz not null default now(), data jsonb not null);
create index if not exists orders_created on shop.orders (created_at);
create table if not exists shop.proofs (order_id text primary key references shop.orders on delete cascade, created_at timestamptz not null default now(), data bytea not null);
create table if not exists shop.limits (k text primary key, n int not null, until timestamptz not null);
create table if not exists shop.meta (k text primary key, n bigint not null);
alter table shop.products enable row level security;
alter table shop.photos enable row level security;
alter table shop.orders enable row level security;
alter table shop.proofs enable row level security;
alter table shop.limits enable row level security;
alter table shop.meta enable row level security;
delete from shop.proofs where created_at < now() - interval '30 days';
delete from shop.orders where created_at < now() - interval '365 days';
delete from shop.limits where until < now();
commit;`

let ready
const setup = () => (ready ||= (async () => {
  const db = globalThis.__localDb
  if (db) await db.exec(SETUP)
  else {
    const c = await (pool || open()).connect()
    try { await c.query(SETUP) } catch (e) { c.release(e); throw e }
    c.release()
  }
  // the starting products go in once, ever
  await raw(`with first as (insert into shop.meta values ('seeded', 1) on conflict do nothing returning 1)
    insert into shop.products (id, pos, data, stock)
    select p->>'id', n, p - 'stock', (p->>'stock')::int from jsonb_array_elements($1::text::jsonb) with ordinality as t(p, n)
    where exists (select 1 from first)`, [JSON.stringify(START)])
})().catch((e) => { ready = null; throw e }))

const raw = async (text, values) => (await (globalThis.__localDb || pool || open()).query(text, values)).rows

/** one statement; returns its rows */
export async function sql(text, values = []) {
  await setup()
  return raw(text, values)
}

/** tx(async (q) => ...) runs everything inside together; if anything throws, none of it happened */
export async function tx(work) {
  await setup()
  if (globalThis.__localDb) return globalThis.__localDb.transaction((t) => work(async (s, v = []) => (await t.query(s, v)).rows))
  const c = await pool.connect()
  let broken
  try {
    await c.query('begin')
    const out = await work(async (s, v = []) => (await c.query(s, v)).rows)
    await c.query('commit')
    return out
  } catch (e) {
    await c.query('rollback').catch((x) => { broken = x })
    throw e
  } finally { c.release(broken) }
}
