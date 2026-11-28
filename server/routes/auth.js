import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { clearAdminSession, createRequireAdmin, setAdminSession } from '../adminAuth.js';
import { validateBody } from '../validation.js';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(128),
});

export default function createAuthRoutes(database, config) {
  const router = Router();
  const requireAdmin = createRequireAdmin(database, config);

  router.post('/auth/login', validateBody(loginSchema), async (req, res) => {
    const admins = await database.readCollection('admins');
    const admin = admins.find((entry) => entry.email === req.body.email && entry.active !== false);
    if (!admin || !(await bcrypt.compare(req.body.password, admin.passwordHash))) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
    }
    setAdminSession(res, admin, config);
    res.json({
      ok: true,
      admin: { id: admin.id, email: admin.email, role: admin.role },
    });
  });

  router.post('/auth/logout', (_req, res) => {
    clearAdminSession(res, config);
    res.json({ ok: true });
  });

  router.get('/auth/me', requireAdmin, (req, res) => {
    res.json({ ok: true, admin: req.admin });
  });

  return router;
}

export { loginSchema };
