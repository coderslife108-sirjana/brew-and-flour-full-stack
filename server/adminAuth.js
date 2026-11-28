import jwt from 'jsonwebtoken';

const SESSION_COOKIE = 'admin_session';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

export function setAdminSession(res, admin, config) {
  const token = jwt.sign({ role: admin.role }, config.JWT_SECRET, {
    subject: String(admin.id),
    expiresIn: '8h',
  });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: config.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: SESSION_DURATION_MS,
    path: '/api',
  });
}

export function clearAdminSession(res, config) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: config.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/api',
  });
}

export function createRequireAdmin(database, config) {
  return async (req, res, next) => {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }

    let claims;
    try {
      claims = jwt.verify(token, config.JWT_SECRET);
    } catch {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }

    const admins = await database.readCollection('admins');
    const admin = admins.find((entry) => String(entry.id) === claims.sub && entry.active !== false);
    if (!admin) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }
    if (admin.role !== 'admin' || claims.role !== admin.role) {
      return res.status(403).json({ ok: false, error: 'Administrative access is required.' });
    }

    req.admin = { id: admin.id, email: admin.email, role: admin.role };
    next();
  };
}

export { SESSION_COOKIE };
