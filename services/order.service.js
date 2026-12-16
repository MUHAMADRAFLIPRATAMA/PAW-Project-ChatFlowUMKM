const httpError = (message, status) => Object.assign(new Error(message), { status });
const productModel = require('../models/productModel');

const normalizeItems = items => (Array.isArray(items) ? items : [])
  .map(item => ({ name: String(item.name || ''), price: Number(item.price) || 0, quantity: Number(item.quantity) || 0 }))
  .filter(item => item.name && item.price >= 0 && item.quantity > 0);

const buildOrder = body => {
  const items = normalizeItems(body.items);
  if (!items.length) throw httpError('Keranjang kosong atau tidak valid.', 400);

  return {
    items,
    total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    customer: String(body.customer || '').slice(0, 100),
    note: String(body.note || '').slice(0, 300),
    createdAt: new Date().toISOString()
  };
};

const notifyN8n = async order => {
  const webhook = process.env.N8N_ORDER_WEBHOOK_URL;
  if (!webhook) return false;

  try {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
      signal: AbortSignal.timeout(Number(process.env.N8N_ORDER_TIMEOUT_MS) || 5000)
    });
    return response.ok;
  } catch (error) {
    return false;
  }
};

const createOrder = async body => {
  const order = buildOrder(body);
  await productModel.consumeStock(order.items);
  const notified = await notifyN8n(order);
  return { ...order, notified };
};

module.exports = { createOrder };
