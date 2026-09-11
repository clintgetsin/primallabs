// Netlify serverless function — creates a Stripe Checkout Session.
// Requires env var STRIPE_SECRET_KEY (set in Netlify → Site settings → Environment variables).
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Server-side price list (AUD, GST-inclusive) — the client is never trusted for prices.
const CATALOG = {
  RETA:  { name: 'Retatrutide 15mg',      price: 100 },
  TESA:  { name: 'Tesamorelin 20mg',      price: 125 },
  MOTS:  { name: 'MOTS-c 10mg',           price: 80  },
  BPC:   { name: 'BPC-157 10mg',          price: 65  },
  TB500: { name: 'TB-500 10mg',           price: 95  },
  GHK:   { name: 'GHK-Cu 100mg',          price: 120 },
};

const SHIP = {
  express:  { label: 'Express Post', price: 18, prefix: 'EX', eta: '1–3 business days' },
  standard: { label: 'Standard Post', price: 9,  prefix: 'DO', eta: '3–7 business days' },
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }
  try {
    const { items = [], ship = 'express', origin } = JSON.parse(event.body || '{}');
    const base = origin || ('https://' + (event.headers.host || ''));
    const shipOpt = SHIP[ship] || SHIP.express;

    const clean = items
      .filter((i) => i && CATALOG[i.sku] && i.qty > 0)
      .map((i) => ({ sku: i.sku, qty: Math.min(99, Math.floor(i.qty)) }));

    if (clean.length === 0) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Your cart is empty.' }) };
    }

    const subtotal = clean.reduce((a, i) => a + CATALOG[i.sku].price * i.qty, 0);
    const freeShip = subtotal >= 200;
    const shipCost = freeShip ? 0 : shipOpt.price;

    const line_items = clean.map((i) => ({
      quantity: i.qty,
      price_data: {
        currency: 'aud',
        unit_amount: CATALOG[i.sku].price * 100, // cents
        product_data: { name: CATALOG[i.sku].name, metadata: { sku: 'PL-' + i.sku } },
      },
    }));

    const ref = shipOpt.prefix + '-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items,
      currency: 'aud',
      // Ask Stripe to collect the customer's delivery address (for packing/shipping):
      shipping_address_collection: {
        allowed_countries: ['AU','NZ','US','CA','GB','IE','SG','HK','JP','DE','FR','NL','SE','NO','DK','FI','ES','IT','CH','AT','BE','PT'],
      },
      // The shipping method the customer chose, priced server-side (free over $200):
      shipping_options: [{
        shipping_rate_data: {
          type: 'fixed_amount',
          fixed_amount: { amount: shipCost * 100, currency: 'aud' },
          display_name: shipOpt.label + (freeShip ? ' (free over $200)' : '') + ' · ' + shipOpt.eta,
        },
      }],
      phone_number_collection: { enabled: true },
      metadata: { reference: ref, ship_method: shipOpt.label },
      payment_intent_data: { description: 'Primal Labs order ' + ref },
      success_url: base + '/cart.html?paid=1&ref=' + encodeURIComponent(ref),
      cancel_url: base + '/cart.html',
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: session.url }),
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message || 'Server error' }) };
  }
};
