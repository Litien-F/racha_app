import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { findPlayerInRacha } from "@/server/repositories/playerRepository";
import { findVoteAverage, savePlayerVote } from "@/server/repositories/voteRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { createVoteSchema } from "@/server/validation/player";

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
    const average = await findVoteAverage(id, playerId);
    return Response.json({ average });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; playerId: string }> },
) {
  try {
    assertRateLimit(clientKey(request, "player-vote"), 40, 60_000);
    const { id, playerId } = await params;
    await requireRacha(id);
    const player = await findPlayerInRacha(id, playerId);
    if (!player) {
      throw new AppError("Jogador não encontrado neste racha.", 404);
    }

    const body = await request.json().catch(() => null);
    const parsed = createVoteSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message || "Voto inválido.", 400);
    }

    const average = await savePlayerVote(id, playerId, parsed.data);
    return Response.json({ average }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
