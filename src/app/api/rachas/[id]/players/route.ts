import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { detectImageType } from "@/server/images/detectImageType";
import { preparePlayerPhoto } from "@/server/images/preparePlayerPhoto";
import {
  createPlayer,
  deletePlayerInRacha,
  listPlayersByRacha,
  markAllPlayersAbsent,
  markPlayerHasPhoto,
} from "@/server/repositories/playerRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { deletePlayerPhoto, savePlayerPhoto } from "@/server/storage/playerPhotos";
import { createPlayerSchema, updatePresenceSchema } from "@/server/validation/player";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await requireRacha(id);
    const players = await listPlayersByRacha(id);
    return Response.json({ players });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertRateLimit(clientKey(request, "players-presence"), 20, 60_000);
    const { id } = await params;
    await requireRacha(id);

    const body = await request.json().catch(() => null);
    const parsed = updatePresenceSchema.safeParse(body);
    if (!parsed.success || parsed.data.confirmed) {
      throw new AppError("Informe que todos os jogadores devem ficar ausentes.", 400);
    }

    const updated = await markAllPlayersAbsent(id);
    const players = await listPlayersByRacha(id);
    return Response.json({ updated, players });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    try {
      assertRateLimit(clientKey(request, `create-player:${id}`), 120, 60_000);
    } catch (error) {
      if (error instanceof AppError && error.status === 429) {
        throw new AppError("Não foi possível cadastrar o jogador.", 429);
      }
      throw error;
    }
    await requireRacha(id);

    const form = await request.formData();
    const parsed = createPlayerSchema.safeParse({
      name: form.get("name"),
      position: form.get("position"),
      attack: form.get("attack"),
      speed: form.get("speed"),
      defense: form.get("defense"),
      technique: form.get("technique"),
      strength: form.get("strength"),
      photoX: form.get("photoX") ?? undefined,
      photoY: form.get("photoY") ?? undefined,
    });
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message || "Dados inválidos.", 400);
    }

    const file = form.get("photo");
    const hasPhoto = file instanceof File && file.size > 0;
    const player = await createPlayer(id, parsed.data);

    if (!hasPhoto) {
      return Response.json({ player }, { status: 201 });
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const photo = await preparePlayerPhoto({
        bytes,
        declaredMime: file.type || detectImageType(bytes) || "",
      });
      await savePlayerPhoto(id, player.id, photo);
      const saved = await markPlayerHasPhoto(id, player.id);
      return Response.json({ player: saved }, { status: 201 });
    } catch (error) {
      await deletePlayerInRacha(id, player.id);
      await deletePlayerPhoto(id, player.id);
      throw error;
    }
  } catch (error) {
    return jsonError(error);
  }
}
