import { ObjectId } from "mongodb";
import type { Video } from "@/domain/video";
import { COLLECTIONS } from "@/server/db/collections";
import { getDb } from "@/server/db/mongo";
import { AppError } from "@/server/http/errors";
import { parseObjectId } from "@/server/security/objectId";
import type { CreateVideoInput } from "@/server/validation/video";

function mapVideo(doc: { _id: ObjectId; rachaId: ObjectId; title?: unknown; url?: unknown }): Video | null {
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
    .map((doc) => mapVideo(doc as { _id: ObjectId; rachaId: ObjectId; title?: unknown; url?: unknown }))
    .filter((video): video is Video => video !== null);
}

export async function createVideo(rachaId: string, input: CreateVideoInput): Promise<Video> {
  const db = await getDb();
  const result = await db.collection(COLLECTIONS.videos).insertOne({
    rachaId: parseObjectId(rachaId, "Racha"),
    title: input.title,
    url: input.url,
    createdAt: new Date(),
  });

  const created = await db.collection(COLLECTIONS.videos).findOne({
    _id: result.insertedId,
    rachaId: parseObjectId(rachaId, "Racha"),
  });
  const video = created ? mapVideo(created as { _id: ObjectId; rachaId: ObjectId; title?: unknown; url?: unknown }) : null;
  if (!video) {
    throw new AppError("Não foi possível salvar o vídeo.", 500);
  }
  return video;
}
