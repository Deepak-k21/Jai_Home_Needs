# Jai Home Needs: order from the shop

Online ordering for **Jai Home Needs** (ஜெய் ஹோம் நீட்ஸ்), 151 Sathy Road, Valliampalayam Pirivu, Coimbatore 641035.

| Address | Who it is for |
| --- | --- |
| `/` | Customers: shop, bill, checkout, then `/order/...` to follow the order |
| `/counter` | Staff: orders to pack and send, with a sound for new ones |
| `/admin` | Owner: orders, sales, stock and prices, add or edit products |

`/counter` and `/admin` ask for the staff password.

## Set up on Vercel (once)

1. In the Vercel project, open **Storage** and add **Supabase** (free plan), connected to this project.
   It adds `POSTGRES_URL`. The tables and starting products are created on the first visit; there is no SQL to run.
2. In **Settings > Environment Variables**, add `STAFF_PASSWORD`: a password of 8 or more letters and numbers. Never put it in this repo.
3. **Redeploy**, so the site picks these up. Until then the shop can be browsed but not ordered from.

Changing `STAFF_PASSWORD` and redeploying signs every staff device out.

## Before customers use it

- **UPI QR:** save the picture as `src/assets/payment/upi-qr.png` (or `.jpg`).
- **UPI ID, opening hours, delivery areas and charges:** `src/data.js`.
- **Prices and stock:** `/admin`. The starting numbers are placeholders.

## Good to know

- A payment screenshot can be faked. Tick "Payment received" only when the money shows in the bank or UPI app.
- The counter and admin screens show the last 8 days. Orders are deleted after a year, payment screenshots after 30 days.
- Supabase's free plan pauses a project after about a week with little use. The shop can then be looked at but not ordered from.
  To wake it: Supabase dashboard > the project > **Resume project**. Nothing is lost.
- The free plan has no automatic backups. In Supabase, orders are in the `shop` schema, table `orders`.

## Code

- `api/index.js` is the only server function; its logic is in `server/shop.js`, and the tables and connection in `server/db.js`.
- `src/totals.js` works out the bill for both the site and the server. The server never trusts prices sent by a phone.
- `server/catalog.js` holds the starting products, copied to the database once.
- Photos in `src/assets/products/` are named after brand and product, e.g. `aavin-toned-milk.jpg`. Sources and licences are in [PHOTO_CREDITS.md](PHOTO_CREDITS.md).

```bash
npm install
npm run dev      # http://localhost:5180, with a throwaway database; staff password: local-only-1234
npm run build
```
