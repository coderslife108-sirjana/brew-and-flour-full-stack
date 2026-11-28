import { Router } from 'express';

function publicImage(image) {
  const visibleImage = { ...image };
  delete visibleImage.publicId;
  delete visibleImage.updatedAt;
  return visibleImage;
}

export default function createCatalogRoutes(database, settings) {
  const router = Router();

  router.get('/settings', (_req, res) => {
    res.json(settings);
  });

  router.get('/menu', async (_req, res) => {
    res.json(await database.readCollection('menu'));
  });

  router.get('/gallery', async (_req, res) => {
    const images = await database.readCollection('gallery');
    res.json(images.map(publicImage));
  });

  return router;
}
