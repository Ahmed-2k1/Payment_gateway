# 💳 Stripe Payment Page Integration  

A simple project implementing a payment page using Stripe. This includes setting up a checkout flow, integrating Stripe's API, and writing minimal backend logic for payment processing. The implementation follows Stripe's documentation with slight modifications.

## 🚀 Tech Stack  
- **Backend:** Node.js / Express.js   
- **Frontend:** React  
- **Payment Processing:** Stripe API  

## 🔗 Features  
✅ Stripe Checkout Integration  
✅ Basic Backend for Payment Processing  
✅ Simple UI for Payment Flow  

📌 Built as a learning exercise to explore Stripe's API.

## ⚙️ Running it locally

**Backend** (`backend/`)
1. `cp .env.example .env` and set `STRIPE_SECRET_KEY` to your Stripe **test** secret key (Stripe Dashboard → Developers → API keys). `.env` is gitignored; never commit it.
2. `npm install`, then `npm start` (listens on port 8282). It refuses to start if `STRIPE_SECRET_KEY` is missing.
3. `npm test` runs the checkout tests (no Stripe account or network needed).

**Frontend** (`frontend/`): set `REACT_APP_KEY` in `frontend/.env` to your Stripe **publishable** key (`pk_...`, safe to expose), then `npm install && npm start`.

## 🔒 Security notes
- **Prices live on the server.** The browser sends only a `productId`; the server looks up the product and its price (`PRODUCTS` in `backend/index.js`) and ignores any price, name or quantity in the request. Add new products there, with the price in cents.
- **Never commit secret keys.** An earlier version of this repo had a Stripe test secret key in `backend/index.js` and `backend/.env`. It remains in the Git history, so that key must be rolled in the Stripe Dashboard and not reused.
