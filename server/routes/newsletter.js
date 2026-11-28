import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../validation.js';

const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
});

export default function createNewsletterRoutes(database, settings, requireAdmin) {
  const router = Router();

  router.post('/newsletter', validateBody(newsletterSchema), async (req, res) => {
    const email = req.body.email;
    const subscribers = await database.readCollection('newsletter');
    if (subscribers.some((subscriber) => subscriber.email === email)) {
      return res.status(200).json({ ok: true, message: "You're already on the list!" });
    }

    await database.appendToCollection('newsletter', {
      id: database.nextId(),
      email,
      subscribedAt: new Date().toISOString(),
    });

    res.status(201).json({
      ok: true,
      message: `Thanks for joining the ${settings.name} newsletter!`,
    });
  });

  router.get('/newsletter', requireAdmin, async (_req, res) => {
    const subscribers = await database.readCollection('newsletter');
    res.json({ count: subscribers.length, subscribers });
  });

  return router;
}

export { newsletterSchema };
