import { Db, MongoClient } from "mongodb";
import { AppError } from "@/server/http/errors";

const globalForMongo = globalThis as typeof globalThis & {
  rachaMongoClient?: Promise<MongoClient>;
};

function readMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new AppError("MongoDB não configurado. Defina MONGODB_URI.", 503);
  }
  return uri;
}

function readMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || "racha_app";
}

async function connectClient(): Promise<MongoClient> {
  const client = new MongoClient(readMongoUri());
  await client.connect();
  return client;
}

export async function getMongoClient(): Promise<MongoClient> {
  if (!globalForMongo.rachaMongoClient) {
    globalForMongo.rachaMongoClient = connectClient().catch((error) => {
      globalForMongo.rachaMongoClient = undefined;
      throw error;
    });
  }

  return globalForMongo.rachaMongoClient;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(readMongoDbName());
}

export async function pingMongo(): Promise<"ok" | "unconfigured" | "error"> {
  if (!process.env.MONGODB_URI?.trim()) {
    return "unconfigured";
  }

  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return "ok";
  } catch {
    return "error";
  }
}
