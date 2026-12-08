require('dotenv').config();
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const cache = require('../lib/cache');
const app = require('../app');
const dbName = `swiftparcel_test_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
let owner, stranger, agentToken, hub, paused, parcel;
const password = crypto.randomBytes(18).toString('base64url');
const bearer = session => `Bearer ${session.token}`;
before(async () => {
  assert.ok(process.env.MONGO_URI, 'Configure MONGO_URI before running tests.');
  process.env.JWT_SECRET ||= crypto.randomBytes(48).toString('hex');
  // Each run creates a fresh, uniquely named database; it never reuses application data.
  await mongoose.connect(process.env.MONGO_URI, { dbName, serverSelectionTimeoutMS: 15000 });
  await Promise.all([Customer.init(),Hub.init(),Parcel.init()]);
  hub = await Hub.create({name:'Test active',city:'Anand',pincode:'388001'});
  paused = await Hub.create({name:'Test paused',city:'Surat',pincode:'395001',isOperational:false});
  const agent = await Customer.create({name:'Test agent',email:'agent@example.test',password:'not-used-for-login',role:'agent'});
  agentToken = jwt.sign({id:agent.id,role:'agent'},process.env.JWT_SECRET,{expiresIn:'1h'});
});
after(async () => {
  cache.flushAll(); cache.close();
  // Only drop the ephemeral database created above, after checking its exact identity.
  if (mongoose.connection.name === dbName && /^swiftparcel_test_\d+_[a-f0-9]+$/.test(dbName)) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
test('registration hashes passwords, ignores elevated role and never returns password', async () => {
  const r=await request(app).post('/api/v1/auth/register').send({name:'Owner',email:'owner@example.test',password,role:'agent'});
  assert.equal(r.status,201);assert.equal(r.body.role,'customer');assert.equal(r.body.customer.password,undefined);owner=r.body;
  const stored=await Customer.findById(owner.customer._id).select('+password');assert.notEqual(stored.password,password);assert.match(stored.password,/^\$2/);
  const other=await request(app).post('/api/v1/auth/register').send({name:'Other',email:'other@example.test',password});stranger=other.body;
  const duplicate=await request(app).post('/api/v1/auth/register').send({name:'Owner',email:'owner@example.test',password});assert.equal(duplicate.status,409);
});
test('login issues one-hour JWT and rejects incorrect passwords',async()=>{
  const r=await request(app).post('/api/v1/auth/login').send({email:'OWNER@example.test',password});assert.equal(r.status,200);assert.equal(r.body.customer.password,undefined);
  const claims=jwt.verify(r.body.token,process.env.JWT_SECRET);assert.equal(claims.exp-claims.iat,3600);
  assert.equal((await request(app).post('/api/v1/auth/login').send({email:'owner@example.test',password:'wrong'})).status,401);
});
test('middleware returns 401, 403 and structured 404/400 without database writes',async()=>{
  assert.equal((await request(app).get('/api/v1/parcels/my')).status,401);
  const expired=jwt.sign({id:owner.customer._id,role:'customer'},process.env.JWT_SECRET,{expiresIn:-1});assert.equal((await request(app).get('/api/v1/parcels/my').set('Authorization',`Bearer ${expired}`)).status,401);
  assert.equal((await request(app).patch(`/api/v1/hubs/${hub.id}`).set('Authorization',bearer(owner))).status,403);
  assert.equal((await request(app).get('/not-a-route')).body.success,false);
  const invalid=await request(app).post('/api/v1/parcels').set('Authorization',bearer(owner)).send({destinationCity:' ',weightKg:'2',serviceType:'invalid'});assert.equal(invalid.status,400);assert.equal(await Parcel.countDocuments(),0);
});
test('booking calculates charge, rejects inactive/missing hubs and creates unique tracking IDs',async()=>{
  const payload={originHubId:hub.id,destinationCity:'Mumbai',weightKg:2,serviceType:'express',charge:1,status:'delivered',customerId:stranger.customer._id};
  const r=await request(app).post('/api/v1/parcels').set('Authorization',bearer(owner)).send(payload);assert.equal(r.status,201);parcel=r.body.parcel;assert.equal(parcel.charge,135);assert.equal(parcel.status,'booked');assert.equal(parcel.customerId,owner.customer._id);
  const r2=await request(app).post('/api/v1/parcels').set('Authorization',bearer(owner)).send(payload);assert.notEqual(r2.body.parcel.trackingId,parcel.trackingId);
  for(const originHubId of [paused.id,new mongoose.Types.ObjectId().toString()])assert.equal((await request(app).post('/api/v1/parcels').set('Authorization',bearer(owner)).send({...payload,originHubId})).status,400);
});
test('list is owner-scoped, newest first, and populates origin hub',async()=>{
  const r=await request(app).get('/api/v1/parcels/my').set('Authorization',bearer(owner));assert.equal(r.body.parcels.length,2);assert.equal(r.body.parcels[0].originHubId.city,'Anand');assert.ok(new Date(r.body.parcels[0].createdAt)>=new Date(r.body.parcels[1].createdAt));
  const other=await request(app).get('/api/v1/parcels/my').set('Authorization',bearer(stranger));assert.equal(other.body.parcels.length,0);
});
test('only owner can cancel, and cancellation cannot be repeated',async()=>{
  const path=`/api/v1/parcels/${parcel._id}/cancel`;
  assert.equal((await request(app).patch(path).set('Authorization',bearer(stranger))).status,403);
  const r=await request(app).patch(path).set('Authorization',bearer(owner));assert.equal(r.status,200);assert.equal(r.body.parcel.status,'cancelled');
  assert.equal((await request(app).patch(path).set('Authorization',bearer(owner))).status,400);
});
test('agent progression forbids skips/backward moves; concurrent updates cannot double-advance',async()=>{
  const p=await Parcel.findOne({status:'booked'});const path=`/api/v1/parcels/${p.id}/status`;const auth=`Bearer ${agentToken}`;
  assert.equal((await request(app).patch(path).set('Authorization',auth).send({status:'delivered'})).status,400);
  const results=await Promise.all([1,2].map(()=>request(app).patch(path).set('Authorization',auth).send({status:'in-transit'})));assert.deepEqual(results.map(r=>r.status).sort(),[200,400]);
  assert.equal((await request(app).patch(path).set('Authorization',auth).send({status:'booked'})).status,400);
  for(const status of ['out-for-delivery','delivered'])assert.equal((await request(app).patch(path).set('Authorization',auth).send({status})).status,200);
  assert.equal((await request(app).patch(path).set('Authorization',auth).send({status:'delivered'})).status,400);
});
test('cache returns MISS then HIT, invalidates on hub update, and refreshes state',async()=>{
  cache.flushAll();const miss=await request(app).get('/api/v1/hubs');assert.equal(miss.headers['x-cache'],'MISS');
  assert.equal((await request(app).get('/api/v1/hubs')).headers['x-cache'],'HIT');
  const toggled=await request(app).patch(`/api/v1/hubs/${hub.id}`).set('Authorization',`Bearer ${agentToken}`);assert.equal(toggled.body.hub.isOperational,false);
  const refreshed=await request(app).get('/api/v1/hubs');assert.equal(refreshed.headers['x-cache'],'MISS');assert.equal(refreshed.body.hubs.find(h=>h._id===hub.id).isOperational,false);
});
test('schema and identifier errors are safe structured JSON',async()=>{
  await assert.rejects(()=>Hub.create({name:'Invalid',city:'Anand',pincode:'123'}),{name:'ValidationError'});
  const invalid=await request(app).patch('/api/v1/parcels/bad-id/cancel').set('Authorization',bearer(owner));assert.equal(invalid.status,400);assert.equal(invalid.body.message,'Invalid record identifier.');assert.equal(invalid.body.stack,undefined);
});
