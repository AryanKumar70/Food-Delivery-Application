# 🍔 QuickBite – Online Food Delivery System

A mini-project prototype of an online food delivery application with a **front-end (React, HTML, CSS, JavaScript)** and a **back-end (Node.js)**. The browser's **localStorage** is used as the database, so no MySQL/MongoDB setup is needed.

## ✨ Features

**Customer**
- Registration & login (passwords stored as SHA-256 hashes)
- Browse restaurants; search by restaurant, cuisine or dish; filter by cuisine / veg; sort by rating, delivery time or name
- Restaurant menu with categories, veg/non-veg markers, sold-out handling
- Cart with quantity update (one restaurant per cart)
- Coupons validated by the Node API (`WELCOME50`, `FLAT75`, `FREEDEL`)
- Bill: item total, discount, delivery fee (free above ₹499), 5% GST
- Checkout with address validation, saved addresses, and simulated payment (Cash / UPI / Card)
- Order placement, live order tracking (Placed → Preparing → Out for Delivery → Delivered), cancel order, reorder, print invoice
- Order history, ratings & reviews (restaurant rating updates), favourite restaurants, profile management

**Admin** (`admin@quickbite.com` / `admin123`)
- Dashboard stats (orders, revenue, customers, restaurants)
- View all orders and update order status
- Add / edit price / toggle availability / delete menu items
- Add / delete restaurants, view customers, reset demo data

## 🧰 Tech stack
| Layer | Technology |
|---|---|
| Front-end | React 18 (CDN build), HTML5, CSS3, JavaScript (ES6+) |
| Back-end | Node.js (built-in `http` module, **no npm packages needed**) |
| Database | Browser `localStorage` |

## 🚀 How to run
1. Install [Node.js](https://nodejs.org) (v16 or newer).
2. Extract the zip and open a terminal in the project folder.
3. Run:
   ```bash
   npm start
   ```
4. Open **http://localhost:3000** in your browser.

> No `npm install` is required. An internet connection is needed (React, Babel and Google Fonts load from CDN).
> To use another port: `PORT=5000 npm start` (Windows PowerShell: `$env:PORT=5000; npm start`).

## 📁 Project structure
```
food-delivery-app/
├── package.json
├── README.md
├── server/
│   ├── server.js      # Node HTTP server: static files + REST API
│   └── data.js        # Seed restaurants, menus and coupons
└── public/
    ├── index.html
    ├── css/styles.css
    └── js/
        ├── db.js      # localStorage "database" layer (users, restaurants, orders, cart)
        └── app.jsx    # React components & routing
```

## 🔌 REST API (Node)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Server status |
| GET | `/api/restaurants` | Seed restaurants & menus (loaded into localStorage on first run) |
| GET | `/api/coupons` | List available coupons |
| POST | `/api/coupons/validate` | Body `{code, subtotal}` → discount details |

## 🗄️ localStorage keys
`qb_users`, `qb_restaurants`, `qb_orders`, `qb_cart`, `qb_session`, `qb_seeded`.
Clear them from DevTools → Application → Local Storage, or use **Admin → Reset demo data**.

## 🧪 Quick demo script
1. Sign up as a customer → browse → add items from a restaurant.
2. Apply coupon `WELCOME50` in the cart → checkout → place order.
3. Watch tracking move through stages (~90 seconds) → rate the order.
4. Log in as admin → change an order's status, edit the menu.

## ⚠️ Notes
- Payments are simulated; no real transactions occur.
- Data lives in one browser only (localStorage), which is fine for a prototype demo.

## 📄 License
MIT
