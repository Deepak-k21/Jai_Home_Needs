// Runs on Cloudflare for every /api request. The pages themselves are static files and don't use this.
import { openDb } from '../server/db.js'
import { handle } from '../server/shop.js'

export default {
  fetch: (req, env) => handle(req, {
    db: openDb(env.DB),
    password: env.STAFF_PASSWORD || '',
    ip: req.headers.get('cf-connecting-ip') || 'local', // set by Cloudflare; a visitor can't fake it
  }),
}
