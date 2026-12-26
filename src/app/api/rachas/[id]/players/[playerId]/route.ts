import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { findPlayerInRacha, updatePlayerPresence } from "@/server/repositories/playerRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { updatePresenceSchema } from "@/server/validation/player";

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
    return Response.json({ player });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; playerId: string }> },
) {
  try {
    assertRateLimit(clientKey(request, "player-presence"), 60, 60_000);
    const { id, playerId } = await params;
    await requireRacha(id);

    const body = await request.json().catch(() => null);
    const parsed = updatePresenceSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("Presença inválida.", 400);
    }

    const player = await updatePlayerPresence(id, playerId, parsed.data.confirmed);
    return Response.json({ player });
  } catch (error) {
    return jsonError(error);
  }
}
