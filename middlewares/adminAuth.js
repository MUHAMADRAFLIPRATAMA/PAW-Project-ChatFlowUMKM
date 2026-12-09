const crypto = require('crypto');

const username = () => process.env.ADMIN_USERNAME || 'admin';
const password = () => process.env.ADMIN_PASSWORD || 'admin123';
const secret = () => process.env.ADMIN_SESSION_SECRET || 'ubah-rahasia-admin';

const sign = value => crypto.createHmac('sha256', secret()).update(value).digest('hex');
const parseCookies = header => Object.fromEntries((header || '').split(';').filter(Boolean).map(item => {
  const index = item.indexOf('=');
  return [item.slice(0, index).trim(), decodeURIComponent(item.slice(index + 1).trim())];
}));

const isAuthenticated = req => {
  const token = parseCookies(req.headers.cookie).admin_session;
  return Boolean(token && token === sign('admin'));
};

exports.loginPage = (req, res) => res.render('login', { error: null });
exports.login = (req, res) => {
  if (req.body.username !== username() || req.body.password !== password()) return res.status(401).render('login', { error: 'Username atau password salah.' });
  res.setHeader('Set-Cookie', `admin_session=${encodeURIComponent(sign('admin'))}; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`);
  res.redirect('/admin/produk');
};
exports.logout = (req, res) => {
  res.setHeader('Set-Cookie', 'admin_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  res.redirect('/admin/login');
};
exports.requireAdmin = (req, res, next) => isAuthenticated(req) ? next() : res.status(401).json({ message: 'Login admin diperlukan.' });
exports.requireAdminPage = (req, res, next) => isAuthenticated(req) ? next() : res.redirect('/admin/login');
