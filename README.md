# Jai Home Needs: order from the shop

Online ordering for **Jai Home Needs** (ஜெய் ஹோம் நீட்ஸ்), 151 Sathy Road, Valliampalayam Pirivu, Coimbatore 641035.
There is no server. Orders reach the shop as WhatsApp messages.

| Address | Who it is for |
| --- | --- |
| `/` | Customers: shop, bill, checkout |
| `/counter` | Staff: orders to pack and send |
| `/admin` | Owner: sales, stock and prices, add or edit products |

## How an order works

1. The customer picks UPI scan, UPI ID, or cash. Both UPI options need a payment screenshot.
2. WhatsApp opens with the order written out. The customer presses send, then sends the screenshot in the same chat.
3. Staff check that the money arrived in the bank or UPI app. A screenshot alone can be faked.
4. Staff open the link at the end of the message. The order appears on the counter screen, and stock goes down.

Orders and sales are kept in one browser, so always use the same phone or computer at the shop.

## Set up before launch

- **UPI QR:** save the picture as `src/assets/payment/upi-qr.png` (or `.jpg`).
- **UPI ID:** `PAYMENT.upiId` in `src/data.js`.
- **WhatsApp number, hours, delivery areas and charges:** `src/data.js`.
- **Prices and stock:** in `/admin`, then publish as below. The starting numbers are placeholders.

## Publishing price, stock and product changes

Changes in `/admin` are a draft on that device. Press **Download catalog file**, then upload it to `src/` on GitHub in place of `catalog.json`. Vercel rebuilds the site by itself.

The admin page has no login. A visitor who opens it can only change their own copy, never the live shop, and cannot see the shop's orders.

## Photos

Files in `src/assets/products/` are named after brand and product, e.g. `aavin-toned-milk.jpg`. Sources and licences are in [PHOTO_CREDITS.md](PHOTO_CREDITS.md).

## Run and deploy

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # production build in dist/
```

Import the repo in Vercel; `vercel.json` has the settings.
