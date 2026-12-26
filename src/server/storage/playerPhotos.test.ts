import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { ObjectId } from "mongodb";
import { COLLECTIONS } from "@/server/db/collections";
import { closeMongo, getDb } from "@/server/db/mongo";
import { deletePlayerPhoto, readPlayerPhoto, savePlayerPhoto } from "@/server/storage/playerPhotos";

process.env.MONGODB_URI ??= "mongodb://127.0.0.1:27017";
process.env.MONGODB_DB ??= "racha_app_test";

describe("playerPhotos", () => {
  const rachaId = new ObjectId().toHexString();
  const playerId = new ObjectId().toHexString();
  const bytes = Buffer.from("foto-jogador-teste");

  after(async () => {
    const db = await getDb();
    await db.collection(COLLECTIONS.playerPhotos).deleteMany({});
    await closeMongo();
  });

  it("grava, lê e apaga a foto no MongoDB", async () => {
    await savePlayerPhoto(rachaId, playerId, bytes);
    const stored = await readPlayerPhoto(rachaId, playerId);
    assert.equal(stored.equals(bytes), true);

    await deletePlayerPhoto(rachaId, playerId);
    await assert.rejects(() => readPlayerPhoto(rachaId, playerId), /Foto não encontrada/);
  });
});
