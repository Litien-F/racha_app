import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import {
  deletePlayerInRacha,
  findPlayerInRacha,
  updatePlayerPhotoFocus,
  updatePlayerPresence,
  updatePlayerProfile,
} from "@/server/repositories/playerRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { deletePlayerPhoto } from "@/server/storage/playerPhotos";
import { updatePhotoFocusSchema, updatePlayerProfileSchema, updatePresenceSchema } from "@/server/validation/player";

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
    assertRateLimit(clientKey(request, "player-update"), 60, 60_000);
    const { id, playerId } = await params;
    await requireRacha(id);

    const body = await request.json().catch(() => null);
    const presence = updatePresenceSchema.safeParse(body);
    if (presence.success) {
      const player = await updatePlayerPresence(id, playerId, presence.data.confirmed);
      return Response.json({ player });
    }

    const photo = updatePhotoFocusSchema.safeParse(body);
    if (photo.success) {
      const player = await updatePlayerPhotoFocus(id, playerId, photo.data.photoX, photo.data.photoY);
      return Response.json({ player });
    }

    const profile = updatePlayerProfileSchema.safeParse(body);
    if (profile.success) {
      const player = await updatePlayerProfile(id, playerId, profile.data);
      return Response.json({ player });
    }

    throw new AppError("Dados do jogador inválidos.", 400);
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; playerId: string }> },
) {
  try {
    assertRateLimit(clientKey(request, "player-delete"), 30, 60_000);
    const { id, playerId } = await params;
    await requireRacha(id);
    const player = await findPlayerInRacha(id, playerId);
    if (!player) {
      throw new AppError("Jogador não encontrado neste racha.", 404);
    }
    await deletePlayerInRacha(id, playerId);
    await deletePlayerPhoto(id, playerId);
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
