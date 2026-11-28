import { Router } from 'express';
import { z } from 'zod';
import { validateBody, validationError } from '../validation.js';

const orderSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(5).max(30),
  items: z
    .array(
      z.object({
        id: z.union([z.string().min(1).max(100), z.number().int()]),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1)
    .max(30),
});

export default function createOrderRoutes(database, requireAdmin) {
  const router = Router();

  router.post('/orders', validateBody(orderSchema), async (req, res) => {
    const menu = await database.readCollection('menu');
    const orderItems = [];

    for (const requested of req.body.items) {
      const item = menu.find((entry) => String(entry.id) === String(requested.id));
      if (!item || !Number.isFinite(item.price) || item.price < 0) {
        return res.status(400).json(
          validationError([
            {
              field: 'items',
              message: 'One or more items are unavailable. Refresh the menu and try again.',
            },
          ]),
        );
      }

      const existing = orderItems.find((entry) => String(entry.id) === String(item.id));
      if (existing) {
        existing.quantity += requested.quantity;
        if (existing.quantity > 50) {
          return res.status(400).json(
            validationError([
              {
                field: 'items',
                message: 'Maximum quantity per item is 50.',
              },
            ]),
          );
        }
      } else {
        orderItems.push({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: requested.quantity,
        });
      }
    }

    const order = {
      id: database.nextId(),
      name: req.body.name,
      phone: req.body.phone,
      fulfillment: 'pickup',
      items: orderItems,
      total: orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
      status: 'received',
      createdAt: new Date().toISOString(),
    };

    await database.appendToCollection('orders', order);
    res.status(201).json({ ok: true, order });
  });

  router.get('/orders', requireAdmin, async (_req, res) => {
    const orders = await database.readCollection('orders');
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(orders);
  });

  return router;
}

export { orderSchema };
