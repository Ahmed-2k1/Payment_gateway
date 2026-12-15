const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { createApp, PRODUCTS } = require("../index");

// A fake Stripe client that records what the server asks Stripe to charge.
let calls;
let failWith;
const fakeStripe = {
  checkout: {
    sessions: {
      create: async (params) => {
        calls.push(params);
        if (failWith) throw failWith;
        return { id: "cs_test_fake_123" };
      },
    },
  },
};

let server;
let baseUrl;

before(async () => {
  server = createApp(fakeStripe).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => {
  calls = [];
  failWith = null;
});

const post = (body, raw) =>
  fetch(`${baseUrl}/create-checkout-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: raw !== undefined ? raw : JSON.stringify(body),
  });

test("a valid product id creates a session at the server's price", async () => {
  const res = await post({ productId: "react-from-meta" });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { id: "cs_test_fake_123" });

  assert.equal(calls.length, 1);
  const item = calls[0].line_items[0];
  assert.equal(item.price_data.unit_amount, PRODUCTS["react-from-meta"].priceInCents);
  assert.equal(item.price_data.product_data.name, "React from Meta");
  assert.equal(item.quantity, 1);
});

test("ATTACK: a price, name or quantity sent by the browser is ignored", async () => {
  const res = await post({
    productId: "react-from-meta",
    price: 0.01,
    quantity: 999,
    product: { productname: "Free stuff", price: 0.01 },
    unit_amount: 1,
  });
  assert.equal(res.status, 200);
  const item = calls[0].line_items[0];
  assert.equal(item.price_data.unit_amount, 1000);
  assert.equal(item.price_data.product_data.name, "React from Meta");
  assert.equal(item.quantity, 1);
});

test("the old request shape (browser-supplied product/price) is rejected", async () => {
  const res = await post({ product: { productname: "React from Meta", price: 0.01 } });
  assert.equal(res.status, 400);
  assert.equal(calls.length, 0);
});

test("unknown, malformed or prototype-poking product ids are rejected without calling Stripe", async () => {
  for (const productId of ["nope", "", "constructor", "__proto__", "toString", 1, null, ["react-from-meta"], {}]) {
    const res = await post({ productId });
    assert.equal(res.status, 400, `productId ${JSON.stringify(productId)}`);
  }
  assert.equal((await post({})).status, 400);
  assert.equal((await post(undefined, "")).status, 400);
  assert.equal(calls.length, 0);
});

test("a Stripe failure returns 502 without leaking Stripe's message", async () => {
  failWith = new Error("Invalid API Key provided: sk_test_SECRET_DETAIL");
  const res = await post({ productId: "react-from-meta" });
  assert.equal(res.status, 502);
  const text = await res.text();
  assert.ok(!text.includes("sk_test"), "response must not contain Stripe error detail");
  assert.deepEqual(JSON.parse(text), { error: "Could not start checkout" });
});

test("every catalog price is a positive whole number of cents", () => {
  for (const [id, p] of Object.entries(PRODUCTS)) {
    assert.ok(Number.isInteger(p.priceInCents) && p.priceInCents > 0, id);
  }
});
