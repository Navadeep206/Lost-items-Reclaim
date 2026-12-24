import jwt from 'jsonwebtoken';

const AUTH_COOKIE = 'foundly_session';
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
};

export function createToken(userId) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters.');
  }
  return jwt.sign({ sub: userId }, secret, { expiresIn: '7d' });
}

export function setAuthCookie(res, userId) {
  res.cookie(AUTH_COOKIE, createToken(userId), {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, cookieOptions);
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) {
    return res.status(401).json({ error: 'Sign in to continue.' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.sub;
    return next();
  } catch {
    clearAuthCookie(res);
    return res.status(401).json({ error: 'Your session is invalid or expired. Sign in again.' });
  }
}

export function optionalAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) {
    req.userId = null;
    return next();
  }
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).sub;
  } catch {
    clearAuthCookie(res);
    req.userId = null;
  }
  return next();
}
