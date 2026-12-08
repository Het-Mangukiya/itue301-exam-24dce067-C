const jwt = require('jsonwebtoken');

module.exports = function authGuard(req, res, next) {
  const authorization = req.get('Authorization');
  const credentials = authorization ? authorization.trim().split(/\s+/) : [];
  const [scheme, token] = credentials;

  if (credentials.length !== 2 || scheme.toLowerCase() !== 'bearer' || !token) {
    return res.status(401).json({ success: false, message: 'Authentication token required.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (typeof payload !== 'object' || !payload.id || !payload.role) {
      return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
    }

    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
  }
};
