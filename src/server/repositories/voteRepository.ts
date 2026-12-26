import { ObjectId } from "mongodb";
import { averagePlayerVotes } from "@/domain/vote";
import type { PlayerAttributes, PlayerVoteAverage } from "@/domain/player";
import { COLLECTIONS } from "@/server/db/collections";
import { getDb } from "@/server/db/mongo";
import { AppError } from "@/server/http/errors";
import { parseObjectId } from "@/server/security/objectId";
import type { CreateVoteInput } from "@/server/validation/player";

const VOTE_ATTRS = {
  attack: 1,
  speed: 1,
  defense: 1,
  technique: 1,
  strength: 1,
} as const;

let indexesReady: Promise<void> | null = null;

async function votesCollection() {
  const db = await getDb();
  const collection = db.collection(COLLECTIONS.playerVotes);
  if (!indexesReady) {
    indexesReady = Promise.all([
      collection.createIndex({ rachaId: 1, playerId: 1 }),
      collection.createIndex(
        { playerId: 1, voterNameLower: 1 },
        { unique: true, partialFilterExpression: { voterNameLower: { $type: "string" } } },
      ),
    ])
      .then(() => undefined)
      .catch((error) => {
        indexesReady = null;
        throw error;
      });
  }
  await indexesReady;
  return collection;
}

let averagesIndexReady: Promise<void> | null = null;

async function averagesCollection() {
  const db = await getDb();
  const collection = db.collection(COLLECTIONS.playerVoteAverages);
  if (!averagesIndexReady) {
    averagesIndexReady = collection
      .createIndex({ rachaId: 1, playerId: 1 }, { unique: true })
      .then(() => undefined)
      .catch((error) => {
        averagesIndexReady = null;
        throw error;
      });
  }
  await averagesIndexReady;
  return collection;
}

function mapAverageDoc(doc: Record<string, unknown>): PlayerVoteAverage | null {
  const voteCount = Number(doc.voteCount);
  if (!Number.isFinite(voteCount) || voteCount < 1) return null;
  return {
    voteCount,
    overall: Number(doc.overall) || 0,
    attributes: {
      attack: Number(doc.attack) || 0,
      speed: Number(doc.speed) || 0,
      defense: Number(doc.defense) || 0,
      technique: Number(doc.technique) || 0,
      strength: Number(doc.strength) || 0,
    },
  };
}

export async function listVoteAveragesByRacha(rachaId: string): Promise<Map<string, PlayerVoteAverage>> {
  const collection = await averagesCollection();
  const docs = await collection.find({ rachaId: parseObjectId(rachaId, "Racha") }).toArray();
  const averages = new Map<string, PlayerVoteAverage>();
  for (const doc of docs) {
    const playerId = doc.playerId instanceof ObjectId ? doc.playerId.toHexString() : "";
    const average = mapAverageDoc(doc);
    if (playerId && average) {
      averages.set(playerId, average);
    }
  }
  return averages;
}

export async function findVoteAverage(rachaId: string, playerId: string): Promise<PlayerVoteAverage | null> {
  const collection = await averagesCollection();
  const doc = await collection.findOne({
    rachaId: parseObjectId(rachaId, "Racha"),
    playerId: parseObjectId(playerId, "Jogador"),
  });
  return doc ? mapAverageDoc(doc) : null;
}

async function recomputeVoteAverage(rachaId: string, playerId: string): Promise<PlayerVoteAverage | null> {
  const votes = await votesCollection();
  const averages = await averagesCollection();
  const rachaObjectId = parseObjectId(rachaId, "Racha");
  const playerObjectId = parseObjectId(playerId, "Jogador");
  const docs = await votes
    .find({ rachaId: rachaObjectId, playerId: playerObjectId }, { projection: VOTE_ATTRS })
    .toArray();

  const attributes = docs.map((doc) => ({
    attack: Number(doc.attack),
    speed: Number(doc.speed),
    defense: Number(doc.defense),
    technique: Number(doc.technique),
    strength: Number(doc.strength),
  })) as PlayerAttributes[];

  const average = averagePlayerVotes(attributes);
  if (!average) {
    await averages.deleteOne({ rachaId: rachaObjectId, playerId: playerObjectId });
    return null;
  }

  await averages.updateOne(
    { rachaId: rachaObjectId, playerId: playerObjectId },
    {
      $set: {
        rachaId: rachaObjectId,
        playerId: playerObjectId,
        voteCount: average.voteCount,
        overall: average.overall,
        attack: average.attributes.attack,
        speed: average.attributes.speed,
        defense: average.attributes.defense,
        technique: average.attributes.technique,
        strength: average.attributes.strength,
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  );

  return average;
}

export async function savePlayerVote(
  rachaId: string,
  playerId: string,
  input: CreateVoteInput,
): Promise<PlayerVoteAverage> {
  const collection = await votesCollection();
  const rachaObjectId = parseObjectId(rachaId, "Racha");
  const playerObjectId = parseObjectId(playerId, "Jogador");
  const now = new Date();
  const attributes = {
    attack: input.attack,
    speed: input.speed,
    defense: input.defense,
    technique: input.technique,
    strength: input.strength,
  };

  if (input.anonymous) {
    await collection.insertOne({
      rachaId: rachaObjectId,
      playerId: playerObjectId,
      anonymous: true,
      voterName: null,
      ...attributes,
      createdAt: now,
      updatedAt: now,
    });
  } else {
    const voterName = input.voterName?.trim() ?? "";
    const voterNameLower = voterName.toLowerCase();
    await collection.updateOne(
      { rachaId: rachaObjectId, playerId: playerObjectId, voterNameLower },
      {
        $set: {
          rachaId: rachaObjectId,
          playerId: playerObjectId,
          anonymous: false,
          voterName,
          voterNameLower,
          ...attributes,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    );
  }

  const average = await recomputeVoteAverage(rachaId, playerId);
  if (!average) {
    throw new AppError("Não foi possível atualizar a média das votações.", 500);
  }
  return average;
}

export async function deleteVotesForPlayer(rachaId: string, playerId: string): Promise<void> {
  const rachaObjectId = parseObjectId(rachaId, "Racha");
  const playerObjectId = parseObjectId(playerId, "Jogador");
  const votes = await votesCollection();
  const averages = await averagesCollection();
  await votes.deleteMany({ rachaId: rachaObjectId, playerId: playerObjectId });
  await averages.deleteOne({ rachaId: rachaObjectId, playerId: playerObjectId });
}
