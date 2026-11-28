import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';
import { z } from 'zod';
import { validateBody, validationError } from '../validation.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const createImageSchema = z.object({
  title: z.string().trim().min(1).max(120),
  category: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9 _-]*$/),
});

const updateImageSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  category: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9 _-]*$/)
    .optional(),
});

class InvalidImageError extends Error {}

const receiveImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
    fields: 2,
    fieldSize: 1000,
    parts: 3,
  },
  fileFilter(_req, file, callback) {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(new InvalidImageError('Use a JPEG, PNG, or WebP image.'));
    }
    callback(null, true);
  },
});

function validateImageFile({ required }) {
  return async (req, res, next) => {
    if (!req.file) {
      if (required) {
        return res
          .status(400)
          .json(validationError([{ field: 'image', message: 'Choose an image file to upload.' }]));
      }
      return next();
    }

    const detectedType = await fileTypeFromBuffer(req.file.buffer);
    if (
      !detectedType ||
      !allowedMimeTypes.has(detectedType.mime) ||
      detectedType.mime !== req.file.mimetype
    ) {
      return res
        .status(400)
        .json(
          validationError([
            { field: 'image', message: 'The file contents must be a JPEG, PNG, or WebP image.' },
          ]),
        );
    }
    next();
  };
}

async function findImage(database, id) {
  const images = await database.readCollection('gallery');
  return images.find((image) => String(image.id) === String(id));
}

async function uploadToStorage(storage, buffer) {
  try {
    return await storage.upload(buffer);
  } catch (error) {
    console.error(`Cloudinary upload failed (${error.name || 'Error'}).`);
    return null;
  }
}

async function destroyFromStorage(storage, publicId) {
  try {
    await storage.destroy(publicId);
    return true;
  } catch (error) {
    console.error(`Cloudinary cleanup failed (${error.name || 'Error'}).`);
    return false;
  }
}

function handleUploadError(error, _req, res, next) {
  if (error instanceof InvalidImageError) {
    return res.status(400).json(validationError([{ field: 'image', message: error.message }]));
  }
  if (error instanceof multer.MulterError) {
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Image must be 5 MB or smaller.'
        : 'Upload one image using the image field.';
    return res.status(status).json({ ok: false, error: message });
  }
  next(error);
}

export default function createImageRoutes(database, requireAdmin, storage) {
  const router = Router();

  router.get('/images', requireAdmin, async (_req, res) => {
    const images = await database.readCollection('gallery');
    images.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    res.json({ images });
  });

  router.post(
    '/images',
    requireAdmin,
    (_req, res, next) => {
      if (!storage)
        return res.status(503).json({ ok: false, error: 'Image storage is not configured.' });
      next();
    },
    receiveImage.single('image'),
    validateImageFile({ required: true }),
    validateBody(createImageSchema),
    async (req, res) => {
      const upload = await uploadToStorage(storage, req.file.buffer);
      if (!upload)
        return res.status(502).json({ ok: false, error: 'Could not upload image to storage.' });

      const now = new Date().toISOString();
      const image = {
        id: randomUUID(),
        title: req.body.title,
        category: req.body.category,
        img: upload.url,
        url: upload.url,
        publicId: upload.publicId,
        createdAt: now,
        updatedAt: now,
      };

      try {
        await database.saveGalleryImage(image);
      } catch (error) {
        const cleaned = await destroyFromStorage(storage, upload.publicId);
        console.error(`Could not save uploaded image metadata (${error.name || 'Error'}).`);
        if (!cleaned) {
          console.error(`Orphaned Cloudinary image requires cleanup: ${upload.publicId}`);
        }
        return res.status(500).json({ ok: false, error: 'Could not save gallery image metadata.' });
      }
      res.status(201).json({ ok: true, image });
    },
  );

  router.put(
    '/images/:id',
    requireAdmin,
    receiveImage.single('image'),
    validateImageFile({ required: false }),
    validateBody(updateImageSchema),
    async (req, res) => {
      const current = await findImage(database, req.params.id);
      if (!current) return res.status(404).json({ ok: false, error: 'Image not found.' });
      if (!req.file && Object.keys(req.body).length === 0) {
        return res
          .status(400)
          .json(
            validationError([
              { field: 'image', message: 'Choose a new image or update its title or category.' },
            ]),
          );
      }
      if (req.file && !storage) {
        return res.status(503).json({ ok: false, error: 'Image storage is not configured.' });
      }

      let upload;
      if (req.file) {
        upload = await uploadToStorage(storage, req.file.buffer);
        if (!upload)
          return res.status(502).json({ ok: false, error: 'Could not upload image to storage.' });
      }

      const updated = {
        ...current,
        ...req.body,
        ...(upload ? { img: upload.url, url: upload.url, publicId: upload.publicId } : {}),
        updatedAt: new Date().toISOString(),
      };

      try {
        await database.saveGalleryImage(updated);
      } catch (error) {
        if (upload) {
          const cleaned = await destroyFromStorage(storage, upload.publicId);
          if (!cleaned) {
            console.error(`Orphaned Cloudinary image requires cleanup: ${upload.publicId}`);
          }
        }
        console.error(`Could not update gallery image metadata (${error.name || 'Error'}).`);
        return res
          .status(500)
          .json({ ok: false, error: 'Could not update gallery image metadata.' });
      }

      let warning;
      if (upload && current.publicId && !(await destroyFromStorage(storage, current.publicId))) {
        warning = 'The image was updated, but its previous Cloudinary file could not be removed.';
      }
      res.json({ ok: true, image: updated, ...(warning ? { warning } : {}) });
    },
  );

  router.delete('/images/:id', requireAdmin, async (req, res) => {
    const current = await findImage(database, req.params.id);
    if (!current) return res.status(404).json({ ok: false, error: 'Image not found.' });
    if (current.publicId && !storage) {
      return res.status(503).json({ ok: false, error: 'Image storage is not configured.' });
    }

    const removed = await database.removeGalleryImage(req.params.id);
    if (!removed) return res.status(404).json({ ok: false, error: 'Image not found.' });

    if (removed.publicId && !(await destroyFromStorage(storage, removed.publicId))) {
      return res.status(502).json({
        ok: false,
        error: 'Image was removed from the gallery, but Cloudinary cleanup failed.',
      });
    }
    res.json({ ok: true, id: removed.id });
  });

  router.use(handleUploadError);
  return router;
}

export { createImageSchema, updateImageSchema, MAX_IMAGE_BYTES };
