# Café Website Template

A reusable café website with a React/Vite client and an Express 5 API. Café identity and location details are loaded from one server-side settings file, while menu and gallery entries are served by the API.

## Project structure

```text
client/                 React pages, reusable components, and Vite configuration
server/
  config/cafe.json      Café identity, contact, hours, palette, and map settings
  data/                 Development JSON collections and menu/gallery seed data
  routes/               Catalog, reservation, contact, newsletter, order, image, and auth APIs
  test/                 API integration, validation, and environment tests
  app.js                Express middleware and route composition
  db.js                 MongoDB connection and development-only JSON storage
  cloudinaryStorage.js  Server-side Cloudinary upload and deletion
```

## Local development

Use Node.js 22.12+ (or 24+) for the current Vite and image-validation dependencies.

1. Copy the root `.env.example` to a single `.env` file in the repository root.
2. Set `JWT_SECRET` to a unique random value of at least 32 characters. Generate one with:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
   ```

3. Optionally set `MONGODB_URI` for MongoDB. In development, leave it empty to use JSON collections under `server/data/`.
4. To enable gallery uploads locally, set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the root `.env`. Without them the rest of the site works, but image upload/update is disabled with an explicit service-unavailable response.
5. Install and start the API:

   ```sh
   cd server
   npm install
   npm run dev
   ```

6. In another terminal, install and start the client:

   ```sh
   cd client
   npm install
   npm run dev
   ```

The client runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:3001`. Both the API and Vite read the same root `.env`; set `VITE_API_PROXY_TARGET` there if the API uses a different local address. Vite only exposes `VITE_`-prefixed settings to the browser.

## Customize the café

Edit [`server/config/cafe.json`](server/config/cafe.json), then restart the API. It is the single source for the public settings returned by `GET /api/settings`:

- `name`, `tagline`, and `aboutText`
- `address`, `phone`, `email`, and `openingHours`
- `socialLinks` (`instagram`, `facebook`, and `tiktok`; use an empty string to hide a link)
- `colors` (the client maps this palette to CSS custom properties)
- `logoUrl` (an HTTP(S) image URL, or an empty string for a text logo)
- `currency` (an ISO 4217 code such as `USD` or `INR`)
- `mapCoordinates` (`latitude` and `longitude`)

The client uses these settings for branding, contact details, maps, opening hours, social links, price formatting, and the theme. Menu and gallery entries are separate content collections: update `server/data/menu.json` and `server/data/gallery.json` when using development JSON storage. With MongoDB, those files seed an empty menu or gallery collection on first read; once seeded, edit the MongoDB collection.

## API

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Minimal health response: `{ "ok": true, "status": "ok" }` |
| `GET` | `/api/settings` | Public | Return the café settings object |
| `GET` | `/api/menu` | Public | List menu items |
| `GET` | `/api/gallery` | Public | List gallery items (Cloudinary public IDs are not exposed) |
| `POST` | `/api/reservations` | Public | Submit a reservation request |
| `GET` | `/api/reservations` | Admin | List reservation requests |
| `POST` | `/api/contact` | Public | Submit a contact message |
| `GET` | `/api/contact` | Admin | List contact messages |
| `POST` | `/api/newsletter` | Public | Subscribe an email address |
| `GET` | `/api/newsletter` | Admin | List subscribers |
| `POST` | `/api/orders` | Public | Submit a pickup request; prices are calculated from the menu |
| `GET` | `/api/orders` | Admin | List pickup requests |
| `GET` | `/api/images` | Admin | List gallery images for management |
| `POST` | `/api/images` | Admin | Upload an image and gallery metadata |
| `PUT` | `/api/images/:id` | Admin | Update metadata and optionally replace the image |
| `DELETE` | `/api/images/:id` | Admin | Remove an image from the gallery and request Cloudinary deletion |
| `POST` | `/api/auth/login` | Public, rate-limited | Log in and set an HTTP-only session cookie |
| `POST` | `/api/auth/logout` | Public | Clear the session cookie |
| `GET` | `/api/auth/me` | Admin | Return the current administrator and role |

Request-body validation failures use `{ "ok": false, "error": "Validation failed", "errors": [{ "field": "...", "message": "..." }] }`. Successful submission and list payloads retain their existing shapes. Health is intentionally limited to `{ ok, status }`.

## Admin account

Create the first administrator from an interactive terminal:

```sh
cd server
npm run admin:create
```

The command prompts for an email and a password (at least 12 characters and no more than 72 UTF-8 bytes); password input is not echoed. Passwords are stored as bcrypt hashes. Sign in at `POST /api/auth/login`; the API uses an HTTP-only, expiring JWT cookie. Admin list routes require the `admin` role. There is no shared admin bearer token or public admin-registration endpoint.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | No | `development`, `test`, or `production`; defaults to `development` |
| `PORT` | No | API port; defaults to `3001` |
| `MONGODB_URI` | Production | MongoDB connection string. Optional in development; JSON fallback is development-only |
| `JWT_SECRET` | Yes | Unique random signing secret, at least 32 characters |
| `CLIENT_ORIGIN` | Production | Exact allowed client origin(s), comma-separated |
| `TRUST_PROXY` | No | Number of trusted proxy hops; defaults to `0` |
| `CLOUDINARY_CLOUD_NAME` | Production | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Production | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Production | Cloudinary API secret; keep server-side only |
| `VITE_API_PROXY_TARGET` | No | Client development proxy target; defaults to `http://localhost:3001` |
| `VITE_API_URL` | Production client build | Public API base URL; leave empty when a reverse proxy serves both on one origin |

Keep the root `.env` and production secrets out of source control. The checked-in `.env.example` contains placeholders only.

## Tests, lint, and builds

Run these commands from each package directory:

```sh
npm test
npm run lint
npm run build
```

The server tests exercise route validation, API response contracts, order price calculation, authentication/roles, image upload/update/delete, format and size limits, body limits, and environment/database modes. The client test covers configured currency formatting.

## Production deployment

1. Set `NODE_ENV=production`, `MONGODB_URI`, a unique `JWT_SECRET`, `CLIENT_ORIGIN`, and all three Cloudinary credentials in the server host's secret/configuration manager. JSON storage is not available in production; an unavailable MongoDB connection prevents the API from starting.
2. Set `TRUST_PROXY` to the number of trusted reverse-proxy hops only when deployed behind a proxy. Terminate TLS at the trusted proxy or API host; production session cookies require HTTPS.
3. Run `npm install` and `npm start` in `server/`.
4. Set `VITE_API_URL` in the client build environment, run `npm run build` in `client/`, and deploy `client/dist/` to a static host. If client and API share an origin, configure the infrastructure to route `/api` to Express and `CLIENT_ORIGIN` to that origin.
5. Run `npm run admin:create` in the server environment to provision the initial administrator.

The API uses Helmet, a CORS origin allow-list, general and submission/login rate limits, and a 16 KB JSON body limit. Configure the correct client origin and trusted-proxy hop count for your hosting setup before opening the site publicly.

## Gallery image uploads

The `/admin` page provides administrator sign-in, a local image preview, upload, metadata editing, replacement, and deletion. Only administrators can manage images; visitors can only view the public gallery. The API accepts JPEG, PNG, and WebP files up to 5 MB, checks the file signature as well as the declared MIME type, and uploads from the server to Cloudinary. MongoDB (or the development JSON collection) stores the Cloudinary secure URL and public ID. Replacing an image removes the old Cloudinary asset after the new image metadata is saved.

Keep all Cloudinary credentials on the server. They are never exposed to Vite or the browser. In production, all three Cloudinary variables are required at startup; local development may omit them to use the other site features while uploads remain disabled.
