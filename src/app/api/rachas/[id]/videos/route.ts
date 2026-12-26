import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { createVideo, listVideosByRacha } from "@/server/repositories/videoRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { createVideoSchema } from "@/server/validation/video";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await requireRacha(id);
    const videos = await listVideosByRacha(id);
    return Response.json({ videos });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertRateLimit(clientKey(request, "create-video"), 30, 60_000);
    const { id } = await params;
    await requireRacha(id);

    const body = await request.json().catch(() => null);
    const parsed = createVideoSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message || "Dados inválidos.", 400);
    }

    const video = await createVideo(id, parsed.data);
    return Response.json({ video }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
