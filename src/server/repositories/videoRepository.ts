import { ObjectId } from "mongodb";
import { isVideoDate, localDateValue, type Video } from "@/domain/video";
import { COLLECTIONS } from "@/server/db/collections";
import { getDb } from "@/server/db/mongo";
import { AppError } from "@/server/http/errors";
import { parseObjectId } from "@/server/security/objectId";
import type { CreateVideoInput } from "@/server/validation/video";

function recordedAtFromDoc(doc: { recordedAt?: unknown; createdAt?: unknown }): string {
  if (typeof doc.recordedAt === "string" && isVideoDate(doc.recordedAt)) {
    return doc.recordedAt;
  }
  if (doc.createdAt instanceof Date && !Number.isNaN(doc.createdAt.getTime())) {
    return localDateValue(doc.createdAt);
  }
  return localDateValue();
}

function mapVideo(doc: {
  _id: ObjectId;
  rachaId: ObjectId;
  title?: unknown;
  url?: unknown;
  recordedAt?: unknown;
  createdAt?: unknown;
}): Video | null {
  if (typeof doc.title !== "string" || typeof doc.url !== "string") return null;
  try {
    if (new URL(doc.url).protocol !== "https:") return null;
  } catch {
    return null;
  }
  return {
    id: doc._id.toHexString(),
    rachaId: doc.rachaId.toHexString(),
    title: doc.title,
    url: doc.url,
    recordedAt: recordedAtFromDoc(doc),
  };
}

export async function listVideosByRacha(rachaId: string): Promise<Video[]> {
  const db = await getDb();
  const docs = await db
    .collection(COLLECTIONS.videos)
    .find({ rachaId: parseObjectId(rachaId, "Racha") })
    .sort({ createdAt: -1 })
    .toArray();

  return docs
    .map((doc) =>
      mapVideo(
        doc as {
          _id: ObjectId;
          rachaId: ObjectId;
          title?: unknown;
          url?: unknown;
          recordedAt?: unknown;
          createdAt?: unknown;
        },
      ),
    )
    .filter((video): video is Video => video !== null);
}

export async function createVideo(rachaId: string, input: CreateVideoInput): Promise<Video> {
  const db = await getDb();
  const result = await db.collection(COLLECTIONS.videos).insertOne({
    rachaId: parseObjectId(rachaId, "Racha"),
    title: input.title,
    url: input.url,
    recordedAt: input.recordedAt,
    createdAt: new Date(),
  });

  const created = await db.collection(COLLECTIONS.videos).findOne({
    _id: result.insertedId,
    rachaId: parseObjectId(rachaId, "Racha"),
  });
  const video = created
    ? mapVideo(
        created as {
          _id: ObjectId;
          rachaId: ObjectId;
          title?: unknown;
          url?: unknown;
          recordedAt?: unknown;
          createdAt?: unknown;
        },
      )
    : null;
  if (!video) {
    throw new AppError("Não foi possível salvar o vídeo.", 500);
  }
  return video;
}

export async function findVideoInRacha(rachaId: string, videoId: string): Promise<Video | null> {
  const db = await getDb();
  const doc = await db.collection(COLLECTIONS.videos).findOne({
    _id: parseObjectId(videoId, "Vídeo"),
    rachaId: parseObjectId(rachaId, "Racha"),
  });
  return doc
    ? mapVideo(
        doc as {
          _id: ObjectId;
          rachaId: ObjectId;
          title?: unknown;
          url?: unknown;
          recordedAt?: unknown;
          createdAt?: unknown;
        },
      )
    : null;
}

export async function deleteVideoInRacha(rachaId: string, videoId: string): Promise<void> {
  const db = await getDb();
  const result = await db.collection(COLLECTIONS.videos).deleteOne({
    _id: parseObjectId(videoId, "Vídeo"),
    rachaId: parseObjectId(rachaId, "Racha"),
  });
  if (result.deletedCount === 0) {
    throw new AppError("Vídeo não encontrado neste racha.", 404);
  }
}
