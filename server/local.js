// Runs the API on your own computer (npm run dev) with a throwaway copy of Cloudflare's database.
// Never used on Cloudflare. Everything resets when the server stops.
export function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      let api
      const start = async () => {
        const { getPlatformProxy } = await import('wrangler')
        const { env, dispose } = await getPlatformProxy({ persist: false })
        server.httpServer?.once('close', dispose)
        const { default: worker } = await import('../worker/index.js')
        return (req) => worker.fetch(req, { DB: env.DB, STAFF_PASSWORD: 'local-only-1234' })
      }
      server.middlewares.use('/api', async (req, res) => {
        const chunks = []
        for await (const c of req) chunks.push(c)
        const r = await (await (api ||= start()))(new Request(`http://localhost/api${req.url.slice(1)}`, {
          method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined,
        }))
        res.writeHead(r.status, Object.fromEntries(r.headers))
        res.end(Buffer.from(await r.arrayBuffer()))
      })
    },
  }
}
