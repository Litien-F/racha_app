import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { deleteVideoInRacha, findVideoInRacha } from "@/server/repositories/videoRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; videoId: string }> },
) {
  try {
    assertRateLimit(clientKey(request, "video-delete"), 30, 60_000);
    const { id, videoId } = await params;
    await requireRacha(id);
    const video = await findVideoInRacha(id, videoId);
    if (!video) {
      throw new AppError("Vídeo não encontrado neste racha.", 404);
    }
    await deleteVideoInRacha(id, videoId);
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
