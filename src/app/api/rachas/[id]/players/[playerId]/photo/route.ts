import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { detectImageType } from "@/server/images/detectImageType";
import { preparePlayerPhoto } from "@/server/images/preparePlayerPhoto";
import { findPlayerInRacha, markPlayerHasPhoto } from "@/server/repositories/playerRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { readPlayerPhoto, savePlayerPhoto } from "@/server/storage/playerPhotos";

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
        "Cache-Control": "private, no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; playerId: string }> },
) {
  try {
    assertRateLimit(clientKey(request, "player-photo"), 30, 60_000);
    const { id, playerId } = await params;
    await requireRacha(id);
    const player = await findPlayerInRacha(id, playerId);
    if (!player) {
      throw new AppError("Jogador não encontrado neste racha.", 404);
    }

    const form = await request.formData();
    const file = form.get("photo");
    if (!(file instanceof File)) {
      throw new AppError("A foto é obrigatória: tire uma foto ou escolha um arquivo.", 400);
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const photo = await preparePlayerPhoto({
      bytes,
      declaredMime: file.type || detectImageType(bytes) || "",
    });
    await savePlayerPhoto(id, playerId, photo);
    const saved = await markPlayerHasPhoto(id, playerId);
    return Response.json({ player: saved });
  } catch (error) {
    return jsonError(error);
  }
}
