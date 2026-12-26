import { COLLECTIONS } from "@/server/db/collections";
import { getDb } from "@/server/db/mongo";
import { AppError } from "@/server/http/errors";
import { mapRachaDoc } from "@/server/repositories/rachaMapper";
import { parseObjectId } from "@/server/security/objectId";
import type { Racha, RachaFormat } from "@/domain/racha";

const RACHA_PROJECTION = { name: 1, format: 1 } as const;

export async function listRachas(): Promise<Racha[]> {
  const db = await getDb();
  const docs = await db.collection(COLLECTIONS.rachas).find({}, { projection: RACHA_PROJECTION }).sort({ name: 1 }).toArray();

  return docs.map(mapRachaDoc).filter((racha): racha is Racha => racha !== null);
}

export async function findRachaById(id: string): Promise<Racha | null> {
  let objectId;
  try {
    objectId = parseObjectId(id, "Racha");
  } catch {
    return null;
  }

  const db = await getDb();
  const doc = await db.collection(COLLECTIONS.rachas).findOne({ _id: objectId }, { projection: RACHA_PROJECTION });
  return doc ? mapRachaDoc(doc) : null;
}

export async function createRacha(input: { name: string; format: RachaFormat }): Promise<Racha> {
  const db = await getDb();
  const result = await db.collection(COLLECTIONS.rachas).insertOne({
    name: input.name,
    format: input.format,
    createdAt: new Date(),
  });

  const created = await findRachaById(result.insertedId.toHexString());
  if (!created) {
    throw new AppError("Não foi possível criar o racha.", 500);
  }

  return created;
}
