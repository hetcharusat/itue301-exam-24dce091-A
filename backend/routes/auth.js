const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const asyncRoute = require('../lib/asyncRoute');
function session(customer) {
  const token = jwt.sign({ id: customer.id, role: customer.role }, process.env.JWT_SECRET, { expiresIn: '1h', algorithm: 'HS256' });
  return { success: true, token, customer, role: customer.role };
}
router.post('/register', asyncRoute(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72 ||
      (phone !== undefined && typeof phone !== 'string')) {
    return res.status(400).json({ success: false, message: 'Enter a name, valid email and a password of at least 8 characters (maximum 72 bytes).' });
  }
  const customer = await Customer.create({ name, email, phone, password: await bcrypt.hash(password, 12), role: 'customer' });
  res.status(201).json(session(customer));
}));
router.post('/login', asyncRoute(async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ success: false, message: 'Email and password are required.' });
  const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!customer || !(await bcrypt.compare(password, customer.password))) return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
  res.json(session(customer));
}));
module.exports = router;
