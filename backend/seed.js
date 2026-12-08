require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Customer = require('./models/Customer');
const Hub = require('./models/Hub');
const Parcel = require('./models/Parcel');
const chargeFor = require('./lib/charge');
async function seed() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  await Promise.all([Customer.init(),Hub.init(),Parcel.init()]);
  const hubs = [];
  for (const data of [
    { name: 'Ahmedabad Central', city: 'Ahmedabad', pincode: '380001', isOperational: true },
    { name: 'Vadodara Gateway', city: 'Vadodara', pincode: '390001', isOperational: true },
    { name: 'Surat South', city: 'Surat', pincode: '395001', isOperational: false }
  ]) hubs.push(await Hub.findOneAndUpdate({ name: data.name }, { $setOnInsert: data }, { upsert: true, new: true, runValidators: true }));
  if (process.env.DEMO_PASSWORD) {
    const password = await bcrypt.hash(process.env.DEMO_PASSWORD, 12);
    const customer = await Customer.findOneAndUpdate({ email: process.env.DEMO_CUSTOMER_EMAIL || 'customer@swiftparcel.test' }, { $setOnInsert: { name: 'Prince Patel', password, role: 'customer', phone: '9876543210' } }, { upsert: true, new: true, runValidators: true });
    await Customer.findOneAndUpdate({ email: process.env.DEMO_AGENT_EMAIL || 'agent@swiftparcel.test' }, { $setOnInsert: { name: 'Delivery Agent', password, role: 'agent' } }, { upsert: true, new: true, runValidators: true });
    const samples = [ ['Mumbai',2,'express','in-transit'], ['Bengaluru',1.5,'standard','booked'], ['Pune',3,'express','out-for-delivery'], ['Jaipur',0.8,'standard','delivered'] ];
    for (const [i, [destinationCity,weightKg,serviceType,status]] of samples.entries()) {
      const trackingId = `SP24DCE091DEMO${i+1}`;
      await Parcel.findOneAndUpdate({ trackingId }, { $setOnInsert: { trackingId, customerId: customer._id, originHubId: hubs[i%2]._id, destinationCity, weightKg, serviceType, status, charge: chargeFor(weightKg,serviceType), createdAt: new Date(Date.now()-i*86400000) } }, { upsert: true, new: true, runValidators: true });
    }
  }
  console.log('Seed complete: three hubs and optional demonstration accounts/parcels. Existing records preserved.');
  await mongoose.disconnect();
}
seed().catch(async error => { console.error('Seed failed:', error.name); await mongoose.disconnect(); process.exitCode=1; });
