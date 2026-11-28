import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { connectDatabase, readCollection } from '../db.js';

describe('database mode', () => {
  it('refuses JSON fallback outside development', async () => {
    await assert.rejects(
      connectDatabase({ NODE_ENV: 'production', MONGODB_URI: '' }),
      /MONGODB_URI is required unless NODE_ENV=development/,
    );
    await assert.rejects(readCollection('menu'), /JSON storage is development-only/);
  });

  it('uses the existing JSON collections only in development when MongoDB is unset', async () => {
    const database = await connectDatabase({ NODE_ENV: 'development', MONGODB_URI: '' });
    const menu = await readCollection('menu');
    assert.deepEqual(database, { type: 'json', connected: false });
    assert.ok(Array.isArray(menu));
  });

  it('falls back to JSON in development when MongoDB is unreachable', async () => {
    const database = await connectDatabase(
      { NODE_ENV: 'development', MONGODB_URI: 'mongodb://unreachable.invalid/cafe' },
      async () => {
        throw new Error('test connection failure');
      },
    );
    assert.deepEqual(database, { type: 'json', connected: false });
  });

  it('fails clearly in production when MongoDB cannot be reached', async () => {
    await assert.rejects(
      connectDatabase(
        { NODE_ENV: 'production', MONGODB_URI: 'mongodb://unreachable.invalid/cafe' },
        async () => {
          throw new Error('test connection failure');
        },
      ),
      /MongoDB connection failed; the production server cannot start/,
    );
  });
});
