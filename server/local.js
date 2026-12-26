// Runs the API on your own computer (npm run dev / npm run preview) with a throwaway in-memory Postgres.
// Never used on Vercel. Everything resets when the server stops.
export function localApi() {
  const mount = (server) => {
    process.env.STAFF_PASSWORD ||= 'local-only-1234'
    let api
    const start = async () => {
      const { PGlite } = await import('@electric-sql/pglite')
      globalThis.__localDb ||= await PGlite.create()
      return (await import('../api/index.js')).default
    }
    server.middlewares.use('/api', async (req, res) => {
      const chunks = []
      for await (const c of req) chunks.push(c)
      const r = await (await (api ||= start())).fetch(new Request(`http://localhost/api${req.url.slice(1)}`, {
        method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined,
      }))
      res.writeHead(r.status, Object.fromEntries(r.headers))
      res.end(Buffer.from(await r.arrayBuffer()))
    })
  }
  return { name: 'local-api', configureServer: mount, configurePreviewServer: mount }
}
