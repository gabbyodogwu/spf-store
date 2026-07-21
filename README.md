# Sophie's Place Fashion — Online Store

A simple, white-background online store for bags, shoes, sunglasses and
accessories, with an admin panel to manage products and a Paystack checkout.

## What's included

- **Storefront** — home page, shop/category browsing, search, product pages,
  cart, and checkout.
- **Admin panel** at `/admin` — sign in, add/edit/delete products (with photo
  upload or image links), and view/update orders.
- **Backend API** (Node/Express) with a simple built-in database (JSON files —
  no separate database server to install).
- **Paystack checkout** — wired up and ready; just needs your live/test keys
  (see below).

The product photos currently in the store are temporary stock photos so the
site isn't empty — replace them with real product photos any time from the
admin panel.

## 1. Install requirements

You'll need [Node.js](https://nodejs.org) version 18 or newer installed.

## 2. Set up the project

```bash
cd spf-store
npm install
cp .env.example .env
```

Open `.env` and fill in:

- `ADMIN_USERNAME` / `ADMIN_PASSWORD` — the login for `/admin` (change these
  from the defaults before going live).
- `JWT_SECRET` — any long random string (this keeps admin logins secure).
- `PAYSTACK_PUBLIC_KEY` / `PAYSTACK_SECRET_KEY` — from your Paystack dashboard
  under **Settings → API Keys & Webhooks**. Use the `pk_test_...` /
  `sk_test_...` keys while testing, and switch to the `pk_live_...` /
  `sk_live_...` keys when ready to accept real payments.

**Until real Paystack keys are added**, the checkout page will let a customer
know online payment isn't set up yet rather than failing silently — orders
placed after that point (test keys) go through Paystack's sandbox, no real
money moves.

## 3. Run it

```bash
npm start
```

Then open:

- Storefront: `http://localhost:4000`
- Admin panel: `http://localhost:4000/admin/login.html`

## 4. Putting it online

This is a normal Node.js app, so it can be deployed to any host that runs
Node — for example Render, Railway, Fly.io, or a VPS. In short:

1. Push this folder to a Git repository (or upload it directly).
2. On your host, set the same environment variables from `.env`.
3. Set the start command to `npm start`.
4. Point your domain at the host once it's live.

If you'd like, share which host you're using and step-by-step deploy
instructions can be put together for that specific platform.

## Notes on the data storage

Products and orders are stored in `server/data/products.json` and
`server/data/orders.json`. This keeps things simple with no database to set
up, and works well for a small-to-medium catalog. If the store grows large or
needs multiple staff editing at once, this can be swapped for a proper
database (e.g. PostgreSQL) later without changing the storefront.

**Back this data up regularly** — for example, download copies of the two
JSON files periodically, or connect the deployment host's automatic backups.

## Project structure

```
spf-store/
  server/            Backend (Express API)
    server.js         App entry point
    db.js              Simple JSON-file database
    routes/            products, orders, admin (auth) routes
    data/               products.json, orders.json
    uploads/            product photos uploaded via the admin panel
  public/             Frontend (storefront)
    index.html, shop.html, product.html, cart.html, checkout.html, ...
    admin/              Admin login + dashboard
    css/, js/           Styles and scripts
  .env.example        Copy to .env and fill in real values
```
