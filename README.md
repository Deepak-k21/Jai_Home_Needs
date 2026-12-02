# Jai Home Needs — order from the shop

A single-store quick-commerce storefront for **Jai Home Needs** (ஜெய் ஹோம் நீட்ஸ்),
151 Sathy Road, Valliampalayam Pirivu, Coimbatore 641035.

Customers browse the shop's aisles, build a bill, and order for delivery or counter pickup.
The shop sees incoming orders on a counter screen.

## Pages

| Route | What it is |
| --- | --- |
| `/` | Storefront: aisles, search (English and Tamil), the bill |
| `/#/track/<orderId>` | Live order tracking with the route map |
| `/#/counter` | Counter screen for shop staff to move orders along |
| `/#/admin` | Shop admin: sales overview, stock & prices, add or edit products |

## Admin

- **Sales overview:** sales, items sold, average bill, a 7-day sales chart, best sellers, items to restock and recent orders.
  Use "Load 7 days of sample sales" to fill it for a demo.
- **Stock & prices:** change stock, MRP and price inline, filter by low, out or hidden stock, and hide products from the shop.
  Stock goes down on its own when a customer orders. Customers see "Only 3 left" or "Sold out".
- **Add product:** name, brand, aisle, size, MRP, price, stock, Tamil name, badge, a photo, and a drawn pack with its colour, with a live preview.

## Product photos

71 of the 72 products ship with real photos: brand packshots from Open Food Facts and its sister sites, and open-licence photos from Wikimedia Commons. Sources and licences are listed in [PHOTO_CREDITS.md](PHOTO_CREDITS.md).
To replace any of them with the shop's own photos, overwrite the file with the same name.


Put a photo in `src/assets/products/` named after the product's brand and name, for example `aavin-toned-milk.jpg`
(`.jpg`, `.png` and `.webp` all work). It replaces the drawn pack for every visitor on the deployed site.
The admin's Add/Edit form shows the exact file name for each product. Photos uploaded in the admin are saved in that browser only.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # production build in dist/
```

## Deploy on Vercel

Import this repo in Vercel. `vercel.json` sets the Vite build (`npm run build` → `dist`), so no settings need changing.

## Notes

- Built with React 18, Vite and Motion. Plain CSS, no UI kit.
- Products without a photo fall back to a hand-drawn SVG pack (`src/Pack.jsx`).
- The catalog and prices in `src/data.js` are sample data.
- Orders, stock and admin edits are stored in the browser (localStorage), so the counter and admin screens see data from the same browser only.
