import { MongoServerError, ObjectId } from "mongodb";
import {
  DEFAULT_PHOTO_X,
  DEFAULT_PHOTO_Y,
  clampPhotoFocus,
  playerPhotoUrl,
  type Player,
} from "@/domain/player";
import { COLLECTIONS } from "@/server/db/collections";
import { getDb } from "@/server/db/mongo";
import { AppError } from "@/server/http/errors";
import { mapPlayerDoc } from "@/server/repositories/playerMapper";
import { deleteVotesForPlayer, findVoteAverage, listVoteAveragesByRacha } from "@/server/repositories/voteRepository";
import { listPlayerIdsWithPhotos, playerHasPhoto } from "@/server/storage/playerPhotos";
import { parseObjectId } from "@/server/security/objectId";
import type { CreatePlayerInput, UpdatePlayerProfileInput } from "@/server/validation/player";

const PLAYER_PROJECTION = {
  rachaId: 1,
  name: 1,
  position: 1,
  attack: 1,
  speed: 1,
  defense: 1,
  technique: 1,
  strength: 1,
  confirmed: 1,
  photoUrl: 1,
  photoX: 1,
  photoY: 1,
} as const;

let indexesReady: Promise<void> | null = null;

async function playersCollection() {
  const db = await getDb();
  const collection = db.collection(COLLECTIONS.players);
  if (!indexesReady) {
    indexesReady = collection
      .createIndex({ rachaId: 1, nameLower: 1 }, { unique: true })
      .then(() => undefined)
      .catch((error) => {
        indexesReady = null;
        throw error;
      });
  }
  await indexesReady;
  return collection;
}

export async function listPlayersByRacha(rachaId: string): Promise<Player[]> {
  const collection = await playersCollection();
  const docs = await collection
    .find({ rachaId: parseObjectId(rachaId, "Racha") }, { projection: PLAYER_PROJECTION })
    .sort({ name: 1 })
    .toArray();

  const averages = await listVoteAveragesByRacha(rachaId);
  const photoIds = await listPlayerIdsWithPhotos(rachaId);
  const players: Player[] = [];
  for (const doc of docs) {
    const id = doc._id.toHexString();
    const hasPhoto = photoIds.has(id) || (await playerHasPhoto(rachaId, id));
    const player = mapPlayerDoc(doc, averages.get(id) ?? null, hasPhoto);
    if (player) players.push(player);
  }
  return players;
}

export async function countPlayersByRacha(rachaId: string): Promise<number> {
  const collection = await playersCollection();
  return collection.countDocuments({ rachaId: parseObjectId(rachaId, "Racha") });
}

export async function findPlayerInRacha(rachaId: string, playerId: string): Promise<Player | null> {
  let playerObjectId: ObjectId;
  try {
    playerObjectId = parseObjectId(playerId, "Jogador");
  } catch {
    return null;
  }

  const collection = await playersCollection();
  const doc = await collection.findOne(
    { _id: playerObjectId, rachaId: parseObjectId(rachaId, "Racha") },
    { projection: PLAYER_PROJECTION },
  );
  if (!doc) return null;
  const average = await findVoteAverage(rachaId, playerId);
  return mapPlayerDoc(doc, average, await playerHasPhoto(rachaId, playerId));
}

export async function createPlayer(rachaId: string, input: CreatePlayerInput): Promise<Player> {
  const collection = await playersCollection();
  const rachaObjectId = parseObjectId(rachaId, "Racha");
  const playerId = new ObjectId();
  try {
    await collection.insertOne({
      _id: playerId,
      rachaId: rachaObjectId,
      name: input.name,
      nameLower: input.name.toLowerCase(),
      position: input.position,
      attack: input.attack,
      speed: input.speed,
      defense: input.defense,
      technique: input.technique,
      strength: input.strength,
      confirmed: true,
      photoUrl: null,
      photoX: clampPhotoFocus(input.photoX ?? DEFAULT_PHOTO_X),
      photoY: clampPhotoFocus(input.photoY ?? DEFAULT_PHOTO_Y),
      createdAt: new Date(),
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new AppError("Já existe um jogador com esse nome neste racha.", 409);
    }
    throw error;
  }

  const created = await findPlayerInRacha(rachaId, playerId.toHexString());
  if (!created) {
    throw new AppError("Não foi possível cadastrar o jogador.", 500);
  }
  return created;
}

export async function deletePlayerInRacha(rachaId: string, playerId: string): Promise<void> {
  const collection = await playersCollection();
  const result = await collection.deleteOne({
    _id: parseObjectId(playerId, "Jogador"),
    rachaId: parseObjectId(rachaId, "Racha"),
  });
  if (result.deletedCount === 0) {
    throw new AppError("Jogador não encontrado neste racha.", 404);
  }
  await deleteVotesForPlayer(rachaId, playerId);
}

export async function markAllPlayersAbsent(rachaId: string): Promise<number> {
  const collection = await playersCollection();
  const result = await collection.updateMany(
    { rachaId: parseObjectId(rachaId, "Racha") },
    { $set: { confirmed: false } },
  );
  return result.modifiedCount;
}

export async function updatePlayerPresence(rachaId: string, playerId: string, confirmed: boolean): Promise<Player> {
  const collection = await playersCollection();
  const result = await collection.findOneAndUpdate(
    { _id: parseObjectId(playerId, "Jogador"), rachaId: parseObjectId(rachaId, "Racha") },
    { $set: { confirmed } },
    { returnDocument: "after", projection: PLAYER_PROJECTION },
  );

  const player = result
    ? mapPlayerDoc(result, await findVoteAverage(rachaId, playerId), await playerHasPhoto(rachaId, playerId))
    : null;
  if (!player) {
    throw new AppError("Jogador não encontrado neste racha.", 404);
  }
  return player;
}

export async function updatePlayerProfile(
  rachaId: string,
  playerId: string,
  input: UpdatePlayerProfileInput,
): Promise<Player> {
  const collection = await playersCollection();
  try {
    const result = await collection.findOneAndUpdate(
      { _id: parseObjectId(playerId, "Jogador"), rachaId: parseObjectId(rachaId, "Racha") },
      { $set: { name: input.name, nameLower: input.name.toLowerCase(), position: input.position } },
      { returnDocument: "after", projection: PLAYER_PROJECTION },
    );

    const player = result
      ? mapPlayerDoc(result, await findVoteAverage(rachaId, playerId), await playerHasPhoto(rachaId, playerId))
      : null;
    if (!player) {
      throw new AppError("Jogador não encontrado neste racha.", 404);
    }
    return player;
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new AppError("Já existe um jogador com esse nome neste racha.", 409);
    }
    throw error;
  }
}

export async function updatePlayerPhotoFocus(
  rachaId: string,
  playerId: string,
  photoX: number,
  photoY: number,
): Promise<Player> {
  const collection = await playersCollection();
  const result = await collection.findOneAndUpdate(
    { _id: parseObjectId(playerId, "Jogador"), rachaId: parseObjectId(rachaId, "Racha") },
    { $set: { photoX: clampPhotoFocus(photoX), photoY: clampPhotoFocus(photoY) } },
    { returnDocument: "after", projection: PLAYER_PROJECTION },
  );

  const player = result
    ? mapPlayerDoc(result, await findVoteAverage(rachaId, playerId), await playerHasPhoto(rachaId, playerId))
    : null;
  if (!player) {
    throw new AppError("Jogador não encontrado neste racha.", 404);
  }
  return player;
}

export async function markPlayerHasPhoto(rachaId: string, playerId: string): Promise<Player> {
  const collection = await playersCollection();
  const result = await collection.findOneAndUpdate(
    { _id: parseObjectId(playerId, "Jogador"), rachaId: parseObjectId(rachaId, "Racha") },
    { $set: { photoUrl: playerPhotoUrl(rachaId, playerId) } },
    { returnDocument: "after", projection: PLAYER_PROJECTION },
  );

  const player = result
    ? mapPlayerDoc(result, await findVoteAverage(rachaId, playerId), true)
    : null;
  if (!player) {
    throw new AppError("Jogador não encontrado neste racha.", 404);
  }
  return player;
}
