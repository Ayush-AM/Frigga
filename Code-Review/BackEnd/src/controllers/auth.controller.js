const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const Session = require('../models/session.model');
const { extractToken, COOKIE_NAME } = require('../middlewares/auth.middleware');

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function buildCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_MS,
    path: '/',
  };
}

async function issueSession(user, req, res) {
  const jti = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await Session.create({
    user: user._id,
    jti,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 250),
    expiresAt,
  });

  const token = jwt.sign(
    { sub: user._id.toString(), jti },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.cookie(COOKIE_NAME, token, buildCookieOptions());
  return token;
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
    });

    const token = await issueSession(user, req, res);
    return res.status(201).json({
      user: user.toSafeObject(),
      token,
    });
  } catch (err) {
    return next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const validPassword = await bcrypt.compare(String(password), user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = await issueSession(user, req, res);
    return res.status(200).json({
      user: user.toSafeObject(),
      token,
    });
  } catch (err) {
    return next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded?.jti) {
          await Session.deleteOne({ jti: decoded.jti });
        }
      } catch {
        // Ignore expired/malformed token during logout
      }
    }

    res.clearCookie(COOKIE_NAME, { path: '/' });
    return res.status(200).json({ message: 'Signed out successfully.' });
  } catch (err) {
    return next(err);
  }
};

exports.getMe = async (req, res) => {
  return res.status(200).json({
    user: req.user.toSafeObject(),
  });
};

exports.updateWorkspace = async (req, res, next) => {
  try {
    const { language = 'javascript', code = '' } = req.body || {};

    req.user.lastWorkspace = {
      language: String(language).slice(0, 32),
      code: String(code).slice(0, 60000),
    };
    await req.user.save();

    return res.status(200).json({
      lastWorkspace: req.user.lastWorkspace,
    });
  } catch (err) {
    return next(err);
  }
};
