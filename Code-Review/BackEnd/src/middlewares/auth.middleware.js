const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const Session = require('../models/session.model');

const COOKIE_NAME = 'verdict_token';

function extractToken(req) {
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const activeSession = await Session.findOne({
      jti: decoded.jti,
      user: decoded.sub,
      expiresAt: { $gt: new Date() },
    });

    if (!activeSession) {
      return res.status(401).json({ error: 'Session expired or signed out. Please sign in again.' });
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists.' });
    }

    req.user = user;
    req.sessionJti = decoded.jti;
    return next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired session token.' });
    }
    return next(err);
  }
}

module.exports = {
  requireAuth,
  extractToken,
  COOKIE_NAME,
};
