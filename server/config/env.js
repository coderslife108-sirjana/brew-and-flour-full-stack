import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    MONGODB_URI: z.string().trim().optional(),
    JWT_SECRET: z.string().optional(),
    CLIENT_ORIGIN: z.string().optional(),
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
    CLOUDINARY_CLOUD_NAME: z.string().trim().optional(),
    CLOUDINARY_API_KEY: z.string().trim().optional(),
    CLOUDINARY_API_SECRET: z.string().trim().optional(),
  })
  .superRefine((env, context) => {
    if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) {
      context.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'must be set to at least 32 characters',
      });
    }
    if (env.JWT_SECRET?.toLowerCase().includes('replace-this')) {
      context.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'must be replaced with a unique random secret',
      });
    }
    if (env.NODE_ENV === 'production' && !env.MONGODB_URI) {
      context.addIssue({
        code: 'custom',
        path: ['MONGODB_URI'],
        message: 'is required in production',
      });
    }
    if (env.NODE_ENV === 'production' && !env.CLIENT_ORIGIN) {
      context.addIssue({
        code: 'custom',
        path: ['CLIENT_ORIGIN'],
        message: 'is required in production',
      });
    }
    const cloudinaryValues = [
      env.CLOUDINARY_CLOUD_NAME,
      env.CLOUDINARY_API_KEY,
      env.CLOUDINARY_API_SECRET,
    ];
    if (cloudinaryValues.some(Boolean) && !cloudinaryValues.every(Boolean)) {
      context.addIssue({
        code: 'custom',
        path: ['CLOUDINARY_CLOUD_NAME'],
        message: 'Cloudinary cloud name, API key, and API secret must be set together',
      });
    }
    if (env.NODE_ENV === 'production' && !cloudinaryValues.every(Boolean)) {
      context.addIssue({
        code: 'custom',
        path: ['CLOUDINARY_CLOUD_NAME'],
        message: 'Cloudinary credentials are required in production',
      });
    }
  });

export function loadEnvironment() {
  dotenv.config({ path: path.join(serverDirectory, '..', '..', '.env') });
  return parseEnvironment(process.env);
}

export function parseEnvironment(environment) {
  const result = envSchema.safeParse(environment);
  if (!result.success) {
    const details = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid server environment:\n- ${details.join('\n- ')}`);
  }

  const origins = (result.data.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  for (const origin of origins) {
    try {
      if (new URL(origin).origin !== origin) throw new Error();
    } catch {
      throw new Error('Invalid CLIENT_ORIGIN: use comma-separated origins without paths.');
    }
  }
  if (origins.length === 0) throw new Error('CLIENT_ORIGIN must include at least one origin.');

  return {
    ...result.data,
    CLIENT_ORIGINS: origins,
  };
}
