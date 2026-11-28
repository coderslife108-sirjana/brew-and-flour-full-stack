import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../app.js';
import { loadCafeSettings } from '../config/settings.js';

const config = {
  NODE_ENV: 'development',
  JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
  CLIENT_ORIGINS: ['http://localhost:5173'],
  TRUST_PROXY: false,
};
const settings = loadCafeSettings();
let passwordHash;

before(async () => {
  passwordHash = await bcrypt.hash('secure-password-123', 4);
});

function createFixture({ role = 'admin', imageStorage, gallery = [] } = {}) {
  const collections = {
    admins: passwordHash
      ? [
          {
            id: 21,
            email: 'owner@example.com',
            passwordHash,
            role,
            active: true,
          },
        ]
      : [],
    menu: [{ id: 'coffee-1', name: 'Coffee', price: 4.5 }],
    gallery: [...gallery],
    reservations: [],
    contacts: [],
    newsletter: [],
    orders: [],
  };
  let id = 100;
  const database = {
    async readCollection(name) {
      return [...(collections[name] || [])];
    },
    async appendToCollection(name, item) {
      collections[name] ??= [];
      collections[name].push(item);
      return item;
    },
    async writeCollection(name, items) {
      collections[name] = [...items];
    },
    async saveGalleryImage(image) {
      const index = collections.gallery.findIndex((entry) => String(entry.id) === String(image.id));
      if (index === -1) collections.gallery.push(image);
      else collections.gallery[index] = image;
      return image;
    },
    async removeGalleryImage(imageId) {
      const index = collections.gallery.findIndex((entry) => String(entry.id) === String(imageId));
      if (index === -1) return null;
      return collections.gallery.splice(index, 1)[0];
    },
    nextId() {
      id += 1;
      return id;
    },
  };
  return {
    app: createApp({ config, database, settings, imageStorage }),
    collections,
  };
}

describe('café API', () => {
  it('serves settings and limits the public health response', async () => {
    const { app } = createFixture();
    const settingsResponse = await request(app).get('/api/settings').expect(200);
    assert.equal(settingsResponse.body.name, settings.name);
    assert.equal(settingsResponse.body.currency, settings.currency);

    const healthResponse = await request(app).get('/api/health').expect(200);
    assert.deepEqual(Object.keys(healthResponse.body).sort(), ['ok', 'status']);
    assert.deepEqual(healthResponse.body, { ok: true, status: 'ok' });
  });

  it('rejects origins outside the configured CORS allow-list', async () => {
    const { app } = createFixture();
    const response = await request(app)
      .get('/api/settings')
      .set('Origin', 'https://untrusted.example')
      .expect(403);
    assert.deepEqual(response.body, { ok: false, error: 'Origin is not allowed.' });
  });

  it('returns a consistent validation error for public request bodies', async () => {
    const { app } = createFixture();
    const invalidBodies = [
      ['/api/contact', { email: 'not-an-email' }],
      ['/api/newsletter', { email: 'not-an-email' }],
      ['/api/reservations', { name: 'Guest', date: '2026-99-99' }],
      [
        '/api/orders',
        { name: 'Guest', phone: '12345', items: [{ id: 'coffee-1', quantity: '2' }] },
      ],
      ['/api/auth/login', { email: 'not-an-email', password: 'bad' }],
    ];

    for (const [path, body] of invalidBodies) {
      const response = await request(app).post(path).send(body).expect(400);
      assert.equal(response.body.ok, false, path);
      assert.equal(response.body.error, 'Validation failed', path);
      assert.ok(Array.isArray(response.body.errors), path);
      assert.ok(
        response.body.errors.every((issue) => typeof issue.field === 'string'),
        path,
      );
    }
  });

  it('preserves public success payloads and computes order prices from the menu', async () => {
    const { app, collections } = createFixture();
    const contact = await request(app)
      .post('/api/contact')
      .send({ name: 'Guest', email: 'guest@example.com', subject: 'Hello', message: 'Hi there' })
      .expect(201);
    assert.deepEqual(Object.keys(contact.body).sort(), ['message', 'ok']);

    const reservation = await request(app)
      .post('/api/reservations')
      .send({
        name: 'Guest',
        phone: '1234567890',
        email: 'guest@example.com',
        date: '2026-11-20',
        time: '18:30',
        guests: '2 Guests',
      })
      .expect(201);
    assert.equal(reservation.body.ok, true);
    assert.equal(reservation.body.reservation.status, 'pending');

    const newsletter = await request(app)
      .post('/api/newsletter')
      .send({ email: 'GUEST@example.com' })
      .expect(201);
    assert.equal(newsletter.body.ok, true);
    assert.equal(collections.newsletter[0].email, 'guest@example.com');

    const order = await request(app)
      .post('/api/orders')
      .send({
        name: 'Guest',
        phone: '1234567890',
        total: 0,
        items: [{ id: 'coffee-1', quantity: 2, price: 0 }],
      })
      .expect(201);
    assert.equal(order.body.order.total, 9);
    assert.equal(order.body.order.items[0].price, 4.5);
  });

  it('returns the standard validation object for unavailable order items', async () => {
    const { app } = createFixture();
    const response = await request(app)
      .post('/api/orders')
      .send({ name: 'Guest', phone: '1234567890', items: [{ id: 'missing', quantity: 1 }] })
      .expect(400);
    assert.equal(response.body.error, 'Validation failed');
    assert.equal(typeof response.body.errors[0].field, 'string');
  });

  it('protects admin routes with expiring role-aware httpOnly cookie sessions', async () => {
    const { app } = createFixture();
    await request(app).get('/api/contact').expect(401);
    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .send({ email: 'owner@example.com', password: 'secure-password-123' })
      .expect(200);

    assert.equal(login.body.admin.role, 'admin');
    assert.equal('token' in login.body, false);
    assert.match(login.headers['set-cookie'][0], /HttpOnly/i);
    await agent.get('/api/auth/me').expect(200);
    await agent.get('/api/contact').expect(200);
    await agent.post('/api/auth/logout').expect(200);
    await agent.get('/api/contact').expect(401);
  });

  it('does not let a non-admin role use administrative endpoints', async () => {
    const { app } = createFixture({ role: 'staff' });
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ email: 'owner@example.com', password: 'secure-password-123' })
      .expect(200);
    await agent.get('/api/reservations').expect(403);
  });

  it('limits JSON request bodies', async () => {
    const { app } = createFixture();
    const oversizedBody = JSON.stringify({ message: 'x'.repeat(17 * 1024) });
    const response = await request(app)
      .post('/api/contact')
      .set('Content-Type', 'application/json')
      .send(oversizedBody)
      .expect(413);
    assert.deepEqual(response.body, { ok: false, error: 'Request body is too large.' });
  });

  it('authenticates and protects gallery image management', async () => {
    const cloudAssets = new Map();
    let nextImageId = 0;
    const imageStorage = {
      async upload(buffer) {
        nextImageId += 1;
        const publicId = `cafe-gallery/${nextImageId}`;
        const url = `https://res.cloudinary.com/test/image/upload/${nextImageId}.png`;
        cloudAssets.set(publicId, buffer);
        return { url, publicId };
      },
      async destroy(publicId) {
        cloudAssets.delete(publicId);
      },
    };
    const { app, collections } = createFixture({ imageStorage });
    const imageBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r9sAAAAASUVORK5CYII=',
      'base64',
    );

    await request(app).get('/api/images').expect(401);
    await request(app)
      .post('/api/images')
      .attach('image', imageBytes, 'coffee.png')
      .field('title', 'Coffee')
      .field('category', 'coffee')
      .expect(401);

    const admin = request.agent(app);
    await admin
      .post('/api/auth/login')
      .send({ email: 'owner@example.com', password: 'secure-password-123' })
      .expect(200);
    const created = await admin
      .post('/api/images')
      .attach('image', imageBytes, 'coffee.png')
      .field('title', 'Coffee')
      .field('category', 'coffee')
      .expect(201);
    const { image } = created.body;
    assert.equal(image.img, image.url);
    assert.equal(image.publicId, 'cafe-gallery/1');
    assert.equal(collections.gallery.length, 1);
    assert.equal(cloudAssets.size, 1);

    const publicGallery = await request(app).get('/api/gallery').expect(200);
    assert.equal(publicGallery.body[0].url, image.url);
    assert.equal('publicId' in publicGallery.body[0], false);
    await admin.get('/api/images').expect(200);

    const updated = await admin
      .put(`/api/images/${image.id}`)
      .attach('image', imageBytes, 'replacement.png')
      .field('title', 'New coffee')
      .field('category', 'drinks')
      .expect(200);
    assert.equal(updated.body.image.title, 'New coffee');
    assert.equal(updated.body.image.publicId, 'cafe-gallery/2');
    assert.equal(cloudAssets.has('cafe-gallery/1'), false);

    await admin.delete(`/api/images/${image.id}`).expect(200);
    assert.equal(collections.gallery.length, 0);
    assert.equal(cloudAssets.size, 0);
  });

  it('rejects spoofed image formats and oversized image files', async () => {
    const imageStorage = {
      upload: async () => ({ url: 'https://example.com/image.png', publicId: 'image' }),
    };
    const { app } = createFixture({ imageStorage });
    const admin = request.agent(app);
    await admin
      .post('/api/auth/login')
      .send({ email: 'owner@example.com', password: 'secure-password-123' })
      .expect(200);

    await admin
      .post('/api/images')
      .attach('image', Buffer.from('not an image'), {
        filename: 'fake.png',
        contentType: 'image/png',
      })
      .field('title', 'Fake')
      .field('category', 'other')
      .expect(400);

    await admin
      .post('/api/images')
      .attach('image', Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: 'large.png',
        contentType: 'image/png',
      })
      .field('title', 'Too large')
      .field('category', 'other')
      .expect(413);
  });

  it('reports when Cloudinary is not configured for local image uploads', async () => {
    const { app } = createFixture();
    const admin = request.agent(app);
    await admin
      .post('/api/auth/login')
      .send({ email: 'owner@example.com', password: 'secure-password-123' })
      .expect(200);
    const response = await admin.post('/api/images').expect(503);
    assert.deepEqual(response.body, { ok: false, error: 'Image storage is not configured.' });
  });
});
