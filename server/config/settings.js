import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const configDirectory = path.dirname(fileURLToPath(import.meta.url));
const httpUrl = z
  .string()
  .url()
  .refine((value) => {
    return URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol);
  }, 'URL must use HTTP or HTTPS');
const optionalUrl = z.union([httpUrl, z.literal('')]);
const hexColor = z.string().regex(/^#[\da-f]{6}$/i);

const cafeSettingsSchema = z.object({
  name: z.string().trim().min(1),
  tagline: z.string().trim().min(1),
  aboutText: z.string().trim().min(1),
  address: z.string().trim().min(1),
  phone: z.string().trim().min(1),
  email: z.string().email(),
  openingHours: z.array(
    z.object({
      day: z.string().trim().min(1),
      hours: z.string().trim().min(1),
    }),
  ),
  socialLinks: z.object({
    instagram: optionalUrl,
    facebook: optionalUrl,
    tiktok: optionalUrl,
  }),
  colors: z.object({
    primary: hexColor,
    primarySoft: hexColor,
    background: hexColor,
    surface: hexColor,
    card: hexColor,
    accent: hexColor,
    accentDeep: hexColor,
    secondary: hexColor,
    text: hexColor,
    muted: hexColor,
    lightText: hexColor,
    border: hexColor,
    danger: hexColor,
  }),
  logoUrl: optionalUrl,
  currency: z.string().regex(/^[A-Z]{3}$/),
  mapCoordinates: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
});

export function loadCafeSettings() {
  const file = path.join(configDirectory, 'cafe.json');
  const rawSettings = JSON.parse(readFileSync(file, 'utf8'));
  const result = cafeSettingsSchema.safeParse(rawSettings);
  if (!result.success) {
    const details = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid café settings in ${file}: ${details.join('; ')}`);
  }
  return result.data;
}

export { cafeSettingsSchema };
