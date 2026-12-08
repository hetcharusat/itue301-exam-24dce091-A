const router = require('express').Router();
const Hub = require('../models/Hub');
const cache = require('../lib/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const asyncRoute = require('../lib/asyncRoute');
router.get('/', asyncRoute(async (req, res) => {
  const cached = cache.get('hubs:all');
  if (cached) return res.set('X-Cache', 'HIT').json({ success: true, hubs: cached });
  const hubs = await Hub.find().sort({ name: 1 }).lean();
  cache.set('hubs:all', hubs, 60);
  res.set('X-Cache', 'MISS').json({ success: true, hubs });
}));
router.patch('/:id', authGuard, authorize('agent', 'admin'), asyncRoute(async (req, res) => {
  const hub = await Hub.findById(req.params.id);
  if (!hub) return res.status(404).json({ success: false, message: 'Hub not found.' });
  // An atomic pipeline toggle prevents two agents from overwriting a stale read.
  const updated = await Hub.findOneAndUpdate({ _id: hub._id }, [{ $set: { isOperational: { $not: ['$isOperational'] }, updatedAt: '$$NOW' } }], { new: true });
  cache.del('hubs:all');
  res.json({ success: true, hub: updated });
}));
module.exports = router;
