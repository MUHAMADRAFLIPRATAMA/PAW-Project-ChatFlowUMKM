const productModel = require('../models/productModel');
const orderService = require('../services/order.service');

const fields = ['name', 'price', 'stock', 'category', 'image'];
const productData = (body, file) => ({
  ...Object.fromEntries(fields.filter(field => field !== 'image' && body[field] !== undefined).map(field => [field, body[field]])),
  ...(file ? { image: `/uploads/${file.filename}` } : body.image !== undefined ? { image: body.image } : {})
});
const invalidNumber = (value, min) => Number.isNaN(Number(value)) || Number(value) < min;
const validateProduct = data => !data.name || !data.category || data.price === undefined || invalidNumber(data.price, 0) || (data.stock !== undefined && invalidNumber(data.stock, 0));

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
    if (validateProduct(data)) return res.status(400).json({ message: 'name, price, dan category wajib diisi; price dan stock harus angka positif' });
    const payload = { ...data, price: Number(data.price) };
    if (data.stock !== undefined) payload.stock = Number(data.stock);
    res.status(201).json(await productModel.create(payload));
  } catch (error) { next(error); }
};
exports.updateProduct = async (req, res, next) => {
  try {
    const data = productData(req.body, req.file);
    if (!Object.keys(data).length || (data.price !== undefined && invalidNumber(data.price, 0)) || (data.stock !== undefined && invalidNumber(data.stock, 0))) return res.status(400).json({ message: 'Data produk tidak valid' });
    if (data.price !== undefined) data.price = Number(data.price);
    if (data.stock !== undefined) data.stock = Number(data.stock);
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
exports.createOrder = async (req, res, next) => {
  try {
    const order = await orderService.createOrder(req.body);
    res.json({ success: true, data: order });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ success: false, message: error.message });
    next(error);
  }
};
