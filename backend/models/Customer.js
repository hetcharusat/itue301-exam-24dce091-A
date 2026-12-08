const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true, select: false },
  phone: { type: String, trim: true, maxlength: 20 },
  role: { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' }
}, { timestamps: true, collection: 'Customer' });
schema.set('toJSON', { transform: (_doc, result) => { delete result.password; return result; } });
module.exports = mongoose.model('Customer', schema);
