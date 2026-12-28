import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { findPlayerInRacha } from "@/server/repositories/playerRepository";
import { findVoteAverage, hasPlayerVoted, savePlayerVote } from "@/server/repositories/voteRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { createVoteSchema } from "@/server/validation/player";
import { voteBlockReason } from "@/domain/vote";

export async function GET(
  request: Request,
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
    const voterPlayerId = new URL(request.url).searchParams.get("voterPlayerId")?.trim() ?? "";
    let alreadyVoted = false;
    if (voterPlayerId) {
      const voter = await findPlayerInRacha(id, voterPlayerId);
      if (!voter) {
        throw new AppError("Selecione o seu nome na lista de jogadores.", 400);
      }
      alreadyVoted = await hasPlayerVoted(id, playerId, voter.id);
    }
    return Response.json({ average, alreadyVoted });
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

    const voter = await findPlayerInRacha(id, parsed.data.voterPlayerId);
    if (!voter) {
      throw new AppError("Selecione o seu nome na lista de jogadores.", 400);
    }

    const alreadyVoted = await hasPlayerVoted(id, playerId, voter.id);
    const blocked = voteBlockReason(voter.id, player.id, alreadyVoted);
    if (blocked) {
      throw new AppError(blocked, voter.id === player.id ? 400 : 409);
    }

    const average = await savePlayerVote(id, playerId, { id: voter.id, name: voter.name }, parsed.data);
    return Response.json({ average }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
