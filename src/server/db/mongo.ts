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
  return uri.replace(/^"|"$/g, "");
}

function readMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || "racha_app";
}

async function connectClient(): Promise<MongoClient> {
  try {
    const client = new MongoClient(readMongoUri());
    await client.connect();
    return client;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("Não foi possível conectar ao MongoDB.", 503);
  }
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

export async function closeMongo(): Promise<void> {
  const pending = globalForMongo.rachaMongoClient;
  globalForMongo.rachaMongoClient = undefined;
  if (!pending) return;
  const client = await pending.catch(() => null);
  await client?.close();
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
