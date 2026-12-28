import { ObjectId } from "mongodb";
import { COLLECTIONS } from "@/server/db/collections";
import { getDb } from "@/server/db/mongo";
import { parseObjectId } from "@/server/security/objectId";

export type StoredTeamDraw = {
  id: string;
  rachaId: string;
  format: number;
  seed: number;
  teams: string[][];
  benchIds: string[];
  createdAt: string;
};

let indexesReady: Promise<void> | null = null;

async function drawsCollection() {
  const db = await getDb();
  const collection = db.collection(COLLECTIONS.teamDraws);
  if (!indexesReady) {
    indexesReady = collection
      .createIndex({ rachaId: 1, createdAt: -1 })
      .then(() => undefined)
      .catch((error) => {
        indexesReady = null;
        throw error;
      });
  }
  await indexesReady;
  return collection;
}

function mapDrawDoc(doc: Record<string, unknown>): StoredTeamDraw | null {
  const id = doc._id instanceof ObjectId ? doc._id.toHexString() : "";
  const rachaId = doc.rachaId instanceof ObjectId ? doc.rachaId.toHexString() : "";
  const teamsValue = Array.isArray(doc.teams) ? doc.teams : [];
  const teams = teamsValue.map((team) => {
    if (!team || typeof team !== "object" || !("playerIds" in team) || !Array.isArray(team.playerIds)) return [];
    return team.playerIds
      .map((playerId: unknown) => (playerId instanceof ObjectId ? playerId.toHexString() : ""))
      .filter(Boolean);
  });
  if (!id || !rachaId || teams.length < 2) return null;

  const benchValue = Array.isArray(doc.benchIds) ? doc.benchIds : [];
  return {
    id,
    rachaId,
    format: Number(doc.format) || 0,
    seed: Number(doc.seed) || 0,
    teams,
    benchIds: benchValue.map((playerId: unknown) => (playerId instanceof ObjectId ? playerId.toHexString() : "")).filter(Boolean),
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : new Date().toISOString(),
  };
}

export async function findLastTeamDraw(rachaId: string): Promise<StoredTeamDraw | null> {
  const collection = await drawsCollection();
  const doc = await collection.find({ rachaId: parseObjectId(rachaId, "Racha") }).sort({ createdAt: -1 }).limit(1).next();
  return doc ? mapDrawDoc(doc) : null;
}

export async function saveTeamDraw(input: {
  rachaId: string;
  format: number;
  seed: number;
  teams: string[][];
  benchIds: string[];
}): Promise<StoredTeamDraw> {
  const collection = await drawsCollection();
  const createdAt = new Date();
  const result = await collection.insertOne({
    rachaId: parseObjectId(input.rachaId, "Racha"),
    format: input.format,
    seed: input.seed,
    teams: input.teams.map((playerIds, index) => ({
      number: index + 1,
      playerIds: playerIds.map((playerId) => parseObjectId(playerId, "Jogador")),
    })),
    benchIds: input.benchIds.map((playerId) => parseObjectId(playerId, "Jogador")),
    createdAt,
  });

  return {
    id: result.insertedId.toHexString(),
    rachaId: input.rachaId,
    format: input.format,
    seed: input.seed,
    teams: input.teams,
    benchIds: input.benchIds,
    createdAt: createdAt.toISOString(),
  };
}
