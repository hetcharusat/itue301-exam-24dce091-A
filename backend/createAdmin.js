require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Customer = require('./models/Customer');
async function main() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  const email = process.env.ADMIN_EMAIL || 'admin@swiftparcel.test';
  const existing = await Customer.findOne({ email }).select('+password');
  let password = process.env.ADMIN_PASSWORD;
  if (existing) {
    if (existing.role !== 'admin') throw new Error('This email belongs to a non-admin account. Choose another ADMIN_EMAIL.');
    if (!password || !(await bcrypt.compare(password, existing.password))) throw new Error('Admin already exists; its password was preserved. Use the existing local credentials.');
  } else {
    password ||= `SP!${crypto.randomBytes(12).toString('base64url')}`;
    await Customer.create({ name: 'SwiftParcel Admin', email, role: 'admin', password: await bcrypt.hash(password, 12) });
    fs.appendFileSync(path.join(__dirname, '.env'), `\nADMIN_EMAIL=${email}\nADMIN_PASSWORD=${password}\n`);
  }
  console.log(JSON.stringify({ email, password, role: 'admin', url: 'http://localhost:5173/' }));
  await mongoose.disconnect();
}
main().catch(async error => { console.error(error.message); await mongoose.disconnect(); process.exitCode = 1; });
