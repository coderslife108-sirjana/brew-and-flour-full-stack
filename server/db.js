import mongoose from 'mongoose';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = path.join(serverDirectory, 'data');
const collectionModels = new Map();
let databaseMode = 'development';
let databaseType = 'json';

function filePath(name) {
  return path.join(dataDirectory, `${name}.json`);
}

function getModel(name) {
  const modelName = `BrewFlour_${name}`;
  if (!collectionModels.has(modelName)) {
    const schema = new mongoose.Schema(
      { id: mongoose.Schema.Types.Mixed },
      { strict: false, collection: name, id: false, minimize: false },
    );
    collectionModels.set(
      modelName,
      mongoose.models[modelName] || mongoose.model(modelName, schema),
    );
  }
  return collectionModels.get(modelName);
}

async function readJsonCollection(name) {
  const file = filePath(name);
  if (!existsSync(file)) return [];
  const raw = await readFile(file, 'utf8');
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('expected a JSON array');
    return data;
  } catch (error) {
    throw new Error(`Could not read ${file}: ${error.message}`);
  }
}

async function writeJsonCollection(name, data) {
  if (!existsSync(dataDirectory)) mkdirSync(dataDirectory, { recursive: true });
  await writeFile(filePath(name), JSON.stringify(data, null, 2), 'utf8');
}

export async function connectDatabase(
  config,
  connectMongo = (uri, options) => mongoose.connect(uri, options),
) {
  databaseMode = config.NODE_ENV;
  if (!config.MONGODB_URI) {
    if (config.NODE_ENV !== 'development') {
      throw new Error('MONGODB_URI is required unless NODE_ENV=development.');
    }
    databaseType = 'json';
    return { type: databaseType, connected: false };
  }

  databaseType = 'mongodb';
  try {
    await connectMongo(config.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    return { type: 'mongodb', connected: mongoose.connection.readyState === 1 };
  } catch (error) {
    if (config.NODE_ENV !== 'development') {
      throw new Error(
        `MongoDB connection failed; the ${config.NODE_ENV} server cannot start (${error.name || 'Error'}).`,
        { cause: error },
      );
    }
    databaseType = 'json';
    console.warn(
      `MongoDB connection failed; using development-only JSON storage (${error.name || 'Error'}).`,
    );
    return { type: 'json', connected: false };
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

export function getDatabaseInfo() {
  const connected = mongoose.connection.readyState === 1;
  return {
    type: databaseType,
    connected,
  };
}

export async function readCollection(name) {
  if (mongoose.connection.readyState === 1) {
    const docs = await getModel(name).find({}).lean();
    if (name === 'menu' || name === 'gallery') {
      if (docs.length === 0) {
        const seed = await readJsonCollection(name);
        if (seed.length > 0) {
          await getModel(name).insertMany(seed);
          return seed;
        }
      }
    }
    return docs.map(({ _id, __v, ...doc }) => ({
      ...doc,
      id: doc.id ?? _id.toString(),
    }));
  }
  if (databaseMode !== 'development') {
    throw new Error('MongoDB is unavailable and JSON storage is development-only.');
  }
  return readJsonCollection(name);
}

export async function writeCollection(name, data) {
  if (mongoose.connection.readyState === 1) {
    await getModel(name).deleteMany({});
    if (data.length > 0) await getModel(name).insertMany(data);
    return;
  }
  if (databaseMode !== 'development') {
    throw new Error('MongoDB is unavailable and JSON storage is development-only.');
  }
  await writeJsonCollection(name, data);
}

export async function appendToCollection(name, item) {
  if (mongoose.connection.readyState === 1) {
    await getModel(name).create(item);
  } else {
    if (databaseMode !== 'development') {
      throw new Error('MongoDB is unavailable and JSON storage is development-only.');
    }
    const items = await readJsonCollection(name);
    items.push(item);
    await writeJsonCollection(name, items);
  }
  return item;
}

function galleryDatabaseId(id) {
  return /^\d+$/.test(String(id)) ? Number(id) : String(id);
}

export async function saveGalleryImage(image) {
  if (mongoose.connection.readyState === 1) {
    const saved = await getModel('gallery')
      .findOneAndUpdate({ id: image.id }, { $set: image }, { upsert: true, new: true })
      .lean();
    const { _id, __v, ...record } = saved;
    return { ...record, id: record.id ?? _id.toString() };
  }
  if (databaseMode !== 'development') {
    throw new Error('MongoDB is unavailable and JSON storage is development-only.');
  }
  const items = await readJsonCollection('gallery');
  const index = items.findIndex((entry) => String(entry.id) === String(image.id));
  if (index === -1) items.push(image);
  else items[index] = image;
  await writeJsonCollection('gallery', items);
  return image;
}

export async function removeGalleryImage(id) {
  const imageId = galleryDatabaseId(id);
  if (mongoose.connection.readyState === 1) {
    const removed = await getModel('gallery').findOneAndDelete({ id: imageId }).lean();
    if (!removed) return null;
    const { _id, __v, ...record } = removed;
    return { ...record, id: record.id ?? _id.toString() };
  }
  if (databaseMode !== 'development') {
    throw new Error('MongoDB is unavailable and JSON storage is development-only.');
  }
  const items = await readJsonCollection('gallery');
  const index = items.findIndex((entry) => String(entry.id) === String(id));
  if (index === -1) return null;
  const [removed] = items.splice(index, 1);
  await writeJsonCollection('gallery', items);
  return removed;
}

let idCounter = Date.now();
export function nextId() {
  idCounter += 1;
  return idCounter;
}
