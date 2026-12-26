import { AppError, jsonError } from "@/server/http/errors";
import { findRachaById } from "@/server/repositories/rachaRepository";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const racha = await findRachaById(id);
    if (!racha) {
      throw new AppError("Racha não encontrado.", 404);
    }
    return Response.json({ racha });
  } catch (error) {
    return jsonError(error);
  }
}
