require("dotenv").config();
const express = require("express");
const cors = require("cors");

const PORT = process.env.PORT || 8282;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

// The server is the only source of truth for what things cost.
// The browser says WHICH product it wants (by id), never how much it costs.
// Prices are integers in cents, which is what Stripe expects.
const PRODUCTS = {
  "react-from-meta": { name: "React from Meta", priceInCents: 1000 },
};

// The Stripe client is passed in so the route can be tested without calling Stripe.
function createApp(stripe) {
  const app = express();

  app.use(express.json());
  app.use(cors({ origin: CLIENT_URL }));

  app.get("/", (req, res) => {
    res.send("It's working absolutely fine");
  });

  app.post("/create-checkout-session", async (req, res) => {
    const { productId } = req.body || {};

    // Own-property check so ids like "constructor" or "__proto__" can't match.
    const product =
      typeof productId === "string" && Object.hasOwn(PRODUCTS, productId)
        ? PRODUCTS[productId]
        : undefined;

    if (!product) {
      return res.status(400).json({ error: "Unknown product" });
    }

    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: product.name },
              unit_amount: product.priceInCents,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${CLIENT_URL}/success`,
        cancel_url: `${CLIENT_URL}/cancel`,
      });

      res.json({ id: session.id });
    } catch (err) {
      // Log the detail server-side; don't leak Stripe error text to the browser.
      console.error("Stripe checkout session failed:", err.message);
      res.status(502).json({ error: "Could not start checkout" });
    }
  });

  return app;
}

module.exports = { createApp, PRODUCTS };

if (require.main === module) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    console.error(
      "STRIPE_SECRET_KEY is not set. Copy backend/.env.example to backend/.env and add your key."
    );
    process.exit(1);
  }

  const app = createApp(require("stripe")(secretKey));
  app.listen(PORT, () => console.log(`listening at port ${PORT}`));
}
