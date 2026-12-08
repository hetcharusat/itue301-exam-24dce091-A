const jwt = require('jsonwebtoken');
module.exports = function authGuard(req, res, next) {
  const match = /^Bearer (\S+)$/.exec(req.headers.authorization || '');
  if (!match) return res.status(401).json({ success: false, message: 'Authentication required.' });
  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!payload.id || !['customer','agent','admin'].includes(payload.role)) throw new Error('Invalid claims');
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch { res.status(401).json({ success: false, message: 'Session expired or invalid. Please sign in again.' }); }
};
