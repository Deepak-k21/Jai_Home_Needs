// The only server function: /api?do=<action>. All the logic is in server/shop.js.
import { handle } from '../server/shop.js'

export default { fetch: handle }
