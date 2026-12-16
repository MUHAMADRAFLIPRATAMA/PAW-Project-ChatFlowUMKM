const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Product = sequelize.define('Product', {
  name: { type: DataTypes.STRING, allowNull: false },
  price: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 0 } },
  stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
  category: { type: DataTypes.STRING, allowNull: false },
  image: { type: DataTypes.STRING, allowNull: true }
}, { tableName: 'products', timestamps: true });

const defaultProducts = [
  { name: 'Kopi Susu Gula Aren', price: 18000, stock: 20, category: 'Minuman', image: '/images/kopi.webp' },
  { name: 'Nasi Goreng Spesial', price: 25000, stock: 15, category: 'Makanan', image: '/images/nasi-goreng.jpg' },
  { name: 'Roti Bakar Cokelat', price: 15000, stock: 12, category: 'Camilan', image: '/images/roti-bakar.webp' }
];

module.exports = {
  getAll: () => Product.findAll({ order: [['id', 'ASC']] }),
  getById: id => Product.findByPk(id),
  create: data => Product.create(data),
  update: async (id, data) => {
    const product = await Product.findByPk(id);
    if (!product) return null;
    return product.update(data);
  },
  remove: async id => {
    const product = await Product.findByPk(id);
    if (!product) return false;
    await product.destroy();
    return true;
  },
  sync: async () => {
    await sequelize.sync();
    const [columns] = await sequelize.query("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'stock'");
    if (!columns.length) {
      await sequelize.query('ALTER TABLE products ADD COLUMN stock INTEGER NOT NULL DEFAULT 0');
      await sequelize.query('UPDATE products SET stock = 10 WHERE stock = 0');
    }
    if (await Product.count() === 0) await Product.bulkCreate(defaultProducts);
  }
};
