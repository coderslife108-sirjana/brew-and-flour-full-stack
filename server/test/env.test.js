import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseEnvironment } from '../config/env.js';

describe('server environment', () => {
  it('defaults to development JSON storage when a Mongo URI is omitted', () => {
    const config = parseEnvironment({ JWT_SECRET: 'x'.repeat(48) });
    assert.equal(config.NODE_ENV, 'development');
    assert.deepEqual(config.CLIENT_ORIGINS, ['http://localhost:5173']);
    assert.equal(config.TRUST_PROXY, 0);
  });

  it('requires MongoDB and an origin allow-list in production', () => {
    assert.throws(
      () => parseEnvironment({ NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(48) }),
      /MONGODB_URI.*required in production.*CLIENT_ORIGIN/s,
    );
  });

  it('rejects weak or example JWT secrets', () => {
    assert.throws(() => parseEnvironment({ JWT_SECRET: 'short' }), /JWT_SECRET/);
    assert.throws(
      () =>
        parseEnvironment({
          JWT_SECRET: 'replace-this-with-a-random-secret-at-least-32-characters',
        }),
      /must be replaced/,
    );
  });

  it('requires complete Cloudinary credentials whenever image storage is configured', () => {
    assert.throws(
      () =>
        parseEnvironment({
          JWT_SECRET: 'x'.repeat(48),
          CLOUDINARY_CLOUD_NAME: 'example',
        }),
      /Cloudinary cloud name, API key, and API secret must be set together/,
    );
  });

  it('requires Cloudinary in production and accepts exact origins and proxy hops', () => {
    const productionEnv = {
      NODE_ENV: 'production',
      JWT_SECRET: 'x'.repeat(48),
      MONGODB_URI: 'mongodb://localhost/cafe',
      CLIENT_ORIGIN: 'https://cafe.example',
      TRUST_PROXY: '1',
      CLOUDINARY_CLOUD_NAME: 'cloud',
      CLOUDINARY_API_KEY: 'key',
      CLOUDINARY_API_SECRET: 'secret',
    };
    const config = parseEnvironment(productionEnv);
    assert.deepEqual(config.CLIENT_ORIGINS, ['https://cafe.example']);
    assert.equal(config.TRUST_PROXY, 1);
    assert.throws(
      () => parseEnvironment({ ...productionEnv, CLOUDINARY_API_SECRET: '' }),
      /Cloudinary credentials are required in production/,
    );
  });
});
