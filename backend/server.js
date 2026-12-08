require('dotenv').config();
const mongoose = require('mongoose');
async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('Set MONGO_URI and a JWT_SECRET of at least 32 characters in .env.');
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  await Promise.all([require('./models/Customer').init(), require('./models/Hub').init(), require('./models/Parcel').init()]);
  require('./listeners/notificationListener');
  const app = require('./app');
  const server = app.listen(process.env.PORT || 4000, () => console.log(`SwiftParcel API ready on port ${process.env.PORT || 4000}`));
  async function stop() { server.close(async () => { await mongoose.disconnect(); process.exit(0); }); }
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
}
if (require.main === module) start().catch(error => { console.error('Startup failed:', error.name, 'Check MongoDB connectivity and .env configuration.'); process.exit(1); });
module.exports = start;
