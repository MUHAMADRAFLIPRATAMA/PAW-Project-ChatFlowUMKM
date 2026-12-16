const productModel = require('../models/productModel');

const fields = ['name', 'price', 'category', 'image'];
const productData = (body, file) => ({
  ...Object.fromEntries(fields.filter(field => field !== 'image' && body[field] !== undefined).map(field => [field, body[field]])),
  ...(file ? { image: `/uploads/${file.filename}` } : body.image !== undefined ? { image: body.image } : {})
});
const validateProduct = data => !data.name || !data.category || data.price === undefined || Number.isNaN(Number(data.price)) || Number(data.price) < 0;

exports.getStatus = (req, res) => res.json({ status: 'success', message: 'ChatFlow UMKM aktif', timestamp: new Date().toISOString() });
exports.getProducts = async (req, res, next) => {
  try { res.json(await productModel.getAll()); } catch (error) { next(error); }
};
exports.getProduct = async (req, res, next) => {
  try {
    const product = await productModel.getById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Produk tidak ditemukan' });
    res.json(product);
  } catch (error) { next(error); }
};
exports.createProduct = async (req, res, next) => {
  try {
    const data = productData(req.body, req.file);
    if (validateProduct(data)) return res.status(400).json({ message: 'name, price, dan category wajib diisi; price harus angka positif' });
    res.status(201).json(await productModel.create({ ...data, price: Number(data.price) }));
  } catch (error) { next(error); }
};
exports.updateProduct = async (req, res, next) => {
  try {
    const data = productData(req.body, req.file);
    if (!Object.keys(data).length || (data.price !== undefined && (Number.isNaN(Number(data.price)) || Number(data.price) < 0))) return res.status(400).json({ message: 'Data produk tidak valid' });
    if (data.price !== undefined) data.price = Number(data.price);
    const product = await productModel.update(req.params.id, data);
    if (!product) return res.status(404).json({ message: 'Produk tidak ditemukan' });
    res.json(product);
  } catch (error) { next(error); }
};
exports.deleteProduct = async (req, res, next) => {
  try {
    if (!await productModel.remove(req.params.id)) return res.status(404).json({ message: 'Produk tidak ditemukan' });
    res.status(204).send();
  } catch (error) { next(error); }
};
exports.renderHome = async (req, res, next) => {
  try { res.render('index', { products: await productModel.getAll() }); } catch (error) { next(error); }
};
exports.renderAdmin = async (req, res, next) => {
  try { res.render('products', { products: await productModel.getAll() }); } catch (error) { next(error); }
};
exports.calculateOrder = (req, res) => {
  const items = (req.body.items || []).map(item => ({ ...item, subtotal: item.price * item.quantity }));
  res.json({ items, total: items.reduce((sum, item) => sum + item.subtotal, 0) });
};
exports.createOrder = async (req, res) => {
  const items = (req.body.items || [])
    .map(item => ({ name: String(item.name || ''), price: Number(item.price) || 0, quantity: Number(item.quantity) || 0 }))
    .filter(item => item.name && item.price >= 0 && item.quantity > 0);

  if (!items.length) return res.status(400).json({ success: false, message: 'Keranjang kosong atau tidak valid.' });

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = {
    items,
    total,
    customer: String(req.body.customer || '').slice(0, 100),
    note: String(req.body.note || '').slice(0, 300),
    createdAt: new Date().toISOString()
  };

  const webhook = process.env.N8N_ORDER_WEBHOOK_URL;
  let notified = false;

  if (webhook) {
    try {
      const response = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
        signal: AbortSignal.timeout(Number(process.env.N8N_ORDER_TIMEOUT_MS) || 5000)
      });
      notified = response.ok;
    } catch (error) {
      notified = false;
    }
  }

  res.json({ success: true, data: { ...order, notified } });
};
