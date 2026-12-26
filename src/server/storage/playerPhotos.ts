import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { AppError } from "@/server/http/errors";
import { parseObjectId } from "@/server/security/objectId";

const UPLOAD_ROOT = path.join(process.cwd(), ".data", "uploads");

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

export async function savePlayerPhoto(rachaId: string, playerId: string, bytes: Buffer): Promise<void> {
  const filePath = photoPath(rachaId, playerId);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, bytes);
}

export async function readPlayerPhoto(rachaId: string, playerId: string): Promise<Buffer> {
  try {
    return await readFile(photoPath(rachaId, playerId));
  } catch {
    throw new AppError("Foto não encontrada.", 404);
  }
}

export async function deletePlayerPhoto(rachaId: string, playerId: string): Promise<void> {
  try {
    await unlink(photoPath(rachaId, playerId));
  } catch {
    // The player record is the source of truth; a missing file is already gone.
  }
}
