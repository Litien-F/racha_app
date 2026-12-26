import { AppError } from "@/server/http/errors";
import { findRachaById } from "@/server/repositories/rachaRepository";
import type { Racha } from "@/domain/racha";

export async function requireRacha(id: string): Promise<Racha> {
  const racha = await findRachaById(id);
  if (!racha) {
    throw new AppError("Racha não encontrado.", 404);
  }
  return racha;
}
