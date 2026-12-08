module.exports = function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Validation failed.', errors: Object.values(err.errors).map(e => e.message) });
  if (err.code === 11000) return res.status(409).json({ success: false, message: 'A record with that unique value already exists.' });
  if (err.name === 'CastError') return res.status(400).json({ success: false, message: 'Invalid record identifier.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ success: false, message: 'Invalid JSON body.' });
  if (err.type === 'entity.too.large') return res.status(400).json({ success: false, message: 'Request body is too large.' });
  console.error('[ERROR]', err.name);
  res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
};
