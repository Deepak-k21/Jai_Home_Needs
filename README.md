# Jai Home Needs: order from the shop

Online ordering for **Jai Home Needs** (ஜெய் ஹோம் நீட்ஸ்), 151 Sathy Road, Valliampalayam Pirivu, Coimbatore 641035.

| Address | Who it is for |
| --- | --- |
| `/` | Customers: shop, bill, checkout, then `/order/...` to follow the order |
| `/counter` | Staff: orders to pack and send, with a sound for new ones |
| `/admin` | Owner: orders, sales, stock and prices, add or edit products |

`/counter` and `/admin` ask for the staff password.

## Put it online (Cloudflare, free plan)

The pages, the server and the database are all in one free Cloudflare account. It should be the shop owner's account.

1. `npx wrangler login` and sign in. `npx wrangler whoami` shows which account will be used.
2. `npm run release` builds and publishes the shop. The first time it also makes the database, and prints the address (`....workers.dev`).
3. `npx wrangler secret put STAFF_PASSWORD` and type a password of 8 or more letters and numbers. Ordering is off until this is set. Never put it in this repo.

After changing the code, run `npm run release` again. Orders, stock and prices are kept.
Changing `STAFF_PASSWORD` signs every staff device out.

## Before customers use it

- **Prices and stock:** check them all in `/admin`. The starting numbers are not the shop's real ones.
- **Turn on online orders:** the switch at the top of `/admin`. It is off on a new site. Turn it off again for holidays.
- **UPI:** save the QR picture as `src/assets/payment/upi-qr.png` (or `.jpg`) and put the UPI ID in `src/data.js`. Each option shows at checkout only after it is added.
- **Opening hours, delivery areas and charges:** `src/data.js`.

## Good to know

- A payment screenshot can be faked. Tick "Payment received" only when the money shows in the bank or UPI app.
- The counter and admin screens show the last 8 days. Orders are deleted after a year, payment screenshots after 30 days.
- Free plan limits each day: 100,000 server requests, 5 million database rows read, 100,000 written. A counter screen open 14 hours uses about 3,400 requests.
- To undo a bad mistake, the database can go back to any minute of the last 7 days: `npx wrangler d1 time-travel restore jaihomeneeds --timestamp=...`.

## Code

- `worker/index.js` answers `/api`; its logic is in `server/shop.js`, and the database tables in `server/db.js`.
- `src/totals.js` works out the bill for both the site and the server. The server never trusts prices sent by a phone.
- `server/catalog.js` holds the starting products, copied to the database once.
- Photos in `src/assets/products/` are named after brand and product, e.g. `aavin-toned-milk.jpg`. Sources and licences are in [PHOTO_CREDITS.md](PHOTO_CREDITS.md).

```bash
npm install
npm run dev      # http://localhost:5180, with a throwaway database; staff password: local-only-1234
npm run build
```
