import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { findPlayerInRacha } from "@/server/repositories/playerRepository";
import { readPlayerPhoto } from "@/server/storage/playerPhotos";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; playerId: string }> },
) {
  try {
    const { id, playerId } = await params;
    await requireRacha(id);
    const player = await findPlayerInRacha(id, playerId);
    if (!player) {
      throw new AppError("Jogador não encontrado neste racha.", 404);
    }

    const bytes = await readPlayerPhoto(id, playerId);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
