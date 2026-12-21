const jwt = require('jsonwebtoken');
const { jwtSecret } = require('./auth');

// Allows both guests (no Authorization header) and signed-in buyers (valid bearer token).
function attachOptionalUser(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }
  const token = authHeader.slice('Bearer '.length);
  try {
    req.user = jwt.verify(token, jwtSecret());
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Token is not valid.' });
  }
}

module.exports = { attachOptionalUser };
