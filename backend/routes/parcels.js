const router = require('express').Router();
const { randomUUID } = require('node:crypto');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const asyncRoute = require('../lib/asyncRoute');
const chargeFor = require('../lib/charge');
const parcelEvents = require('../events/parcelEvents');
const FLOW = ['booked','in-transit','out-for-delivery','delivered'];
router.use(authGuard);
router.post('/', authorize('customer'), validateParcel, asyncRoute(async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;
  const hub = await Hub.findById(originHubId);
  if (!hub || !hub.isOperational) return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational.' });
  const customer = await Customer.findById(req.user.id);
  if (!customer) return res.status(401).json({ success: false, message: 'Customer account no longer exists.' });
  const parcel = await Parcel.create({ customerId: req.user.id, originHubId, destinationCity, weightKg, serviceType,
    charge: chargeFor(weightKg, serviceType), trackingId: `SP${Date.now().toString(36).toUpperCase()}${randomUUID().replaceAll('-','').slice(0,12).toUpperCase()}` });
  parcelEvents.emit('parcel-booked', { trackingId: parcel.trackingId, destinationCity: parcel.destinationCity, email: customer.email });
  await parcel.populate('originHubId', 'name city');
  res.status(201).json({ success: true, parcel });
}));
router.get('/my', authorize('customer'), asyncRoute(async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id }).sort({ createdAt: -1 }).populate('originHubId', 'name city');
  res.json({ success: true, parcels });
}));
router.get('/', authorize('agent', 'admin'), asyncRoute(async (req, res) => {
  const parcels = await Parcel.find().sort({ createdAt: -1 }).limit(200).populate('originHubId', 'name city');
  res.json({ success: true, parcels });
}));
router.patch('/:id/cancel', authorize('customer'), asyncRoute(async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' });
  if (String(parcel.customerId) !== req.user.id) return res.status(403).json({ success: false, message: 'You can cancel only your own parcels.' });
  if (parcel.status !== 'booked') return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled.' });
  const updated = await Parcel.findOneAndUpdate({ _id: parcel._id, customerId: req.user.id, status: 'booked' }, { $set: { status: 'cancelled' } }, { new: true, runValidators: true }).populate('originHubId', 'name city');
  if (!updated) return res.status(400).json({ success: false, message: 'The status changed. Refresh and try again.' });
  res.json({ success: true, parcel: updated });
}));
router.patch('/:id/status', authorize('agent', 'admin'), asyncRoute(async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' });
  const current = FLOW.indexOf(parcel.status);
  if (current < 0 || current === FLOW.length - 1 || FLOW.indexOf(req.body.status) !== current + 1) return res.status(400).json({ success: false, message: 'Advance exactly one step: booked, in-transit, out-for-delivery, delivered.' });
  const updated = await Parcel.findOneAndUpdate({ _id: parcel._id, status: parcel.status }, { $set: { status: req.body.status } }, { new: true, runValidators: true }).populate('originHubId', 'name city');
  if (!updated) return res.status(400).json({ success: false, message: 'Another agent updated this parcel. Refresh and try again.' });
  res.json({ success: true, parcel: updated });
}));
module.exports = router;
