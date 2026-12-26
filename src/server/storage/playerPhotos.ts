import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Binary } from "mongodb";
import { COLLECTIONS } from "@/server/db/collections";
import { getDb } from "@/server/db/mongo";
import { AppError } from "@/server/http/errors";
import { parseObjectId } from "@/server/security/objectId";

const UPLOAD_ROOT = path.join(process.cwd(), ".data", "uploads");

type PlayerPhotoDoc = {
  rachaId: ReturnType<typeof parseObjectId>;
  playerId: ReturnType<typeof parseObjectId>;
  bytes: Binary;
  contentType: "image/jpeg";
  updatedAt: Date;
};

let indexesReady: Promise<void> | null = null;

function photoPath(rachaId: string, playerId: string): string {
  parseObjectId(rachaId, "Racha");
  parseObjectId(playerId, "Jogador");
  const resolved = path.resolve(UPLOAD_ROOT, rachaId, `${playerId}.jpg`);
  const root = path.resolve(UPLOAD_ROOT);
  if (!resolved.startsWith(root + path.sep)) {
    throw new AppError("Caminho de foto inválido.", 400);
  }
  return resolved;
}

async function photosCollection() {
  const db = await getDb();
  const collection = db.collection<PlayerPhotoDoc>(COLLECTIONS.playerPhotos);
  if (!indexesReady) {
    indexesReady = collection
      .createIndex({ playerId: 1 }, { unique: true })
      .then(() => undefined)
      .catch((error) => {
        indexesReady = null;
        throw error;
      });
  }
  await indexesReady;
  return collection;
}

function photoBytes(value: Binary | Buffer | Uint8Array): Buffer {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Binary) return Buffer.from(value.buffer);
  return Buffer.from(value);
}

async function readLegacyPhoto(rachaId: string, playerId: string): Promise<Buffer | null> {
  try {
    return await readFile(photoPath(rachaId, playerId));
  } catch {
    return null;
  }
}

export async function savePlayerPhoto(rachaId: string, playerId: string, bytes: Buffer): Promise<void> {
  const collection = await photosCollection();
  await collection.updateOne(
    { playerId: parseObjectId(playerId, "Jogador") },
    {
      $set: {
        rachaId: parseObjectId(rachaId, "Racha"),
        playerId: parseObjectId(playerId, "Jogador"),
        bytes: new Binary(bytes),
        contentType: "image/jpeg",
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  );

  try {
    const filePath = photoPath(rachaId, playerId);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, bytes);
  } catch {
    // Local disk is optional. Production keeps the photo in MongoDB.
  }
}

export async function readPlayerPhoto(rachaId: string, playerId: string): Promise<Buffer> {
  const collection = await photosCollection();
  const doc = await collection.findOne({
    rachaId: parseObjectId(rachaId, "Racha"),
    playerId: parseObjectId(playerId, "Jogador"),
  });
  if (doc?.bytes) {
    return photoBytes(doc.bytes);
  }

  const legacy = await readLegacyPhoto(rachaId, playerId);
  if (legacy) {
    await savePlayerPhoto(rachaId, playerId, legacy);
    return legacy;
  }

  throw new AppError("Foto não encontrada.", 404);
}

export async function playerHasPhoto(rachaId: string, playerId: string): Promise<boolean> {
  const collection = await photosCollection();
  const doc = await collection.findOne(
    {
      rachaId: parseObjectId(rachaId, "Racha"),
      playerId: parseObjectId(playerId, "Jogador"),
    },
    { projection: { _id: 1 } },
  );
  if (doc) return true;
  return (await readLegacyPhoto(rachaId, playerId)) !== null;
}

export async function listPlayerIdsWithPhotos(rachaId: string): Promise<Set<string>> {
  const collection = await photosCollection();
  const docs = await collection
    .find({ rachaId: parseObjectId(rachaId, "Racha") }, { projection: { playerId: 1 } })
    .toArray();
  const ids = new Set<string>();
  for (const doc of docs) {
    if (doc.playerId) ids.add(doc.playerId.toHexString());
  }
  return ids;
}

export async function deletePlayerPhoto(rachaId: string, playerId: string): Promise<void> {
  const collection = await photosCollection();
  await collection.deleteOne({
    rachaId: parseObjectId(rachaId, "Racha"),
    playerId: parseObjectId(playerId, "Jogador"),
  });

  try {
    await unlink(photoPath(rachaId, playerId));
  } catch {
    // The player record is the source of truth; a missing file is already gone.
  }
}
