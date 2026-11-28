import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../validation.js';

const reservationSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(254),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const parsedDate = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(parsedDate.valueOf()) && parsedDate.toISOString().slice(0, 10) === value;
    }, 'Enter a valid calendar date.'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  guests: z.string().trim().min(1).max(30),
  notes: z.string().trim().max(2000).optional().default(''),
});

export default function createReservationRoutes(database, requireAdmin) {
  const router = Router();

  router.post('/reservations', validateBody(reservationSchema), async (req, res) => {
    const reservation = {
      id: database.nextId(),
      ...req.body,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    await database.appendToCollection('reservations', reservation);
    res.status(201).json({ ok: true, reservation });
  });

  router.get('/reservations', requireAdmin, async (_req, res) => {
    const reservations = await database.readCollection('reservations');
    reservations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(reservations);
  });

  return router;
}

export { reservationSchema };
