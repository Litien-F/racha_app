import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { createMatch } from "@/server/repositories/matchRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { createMatchSchema } from "@/server/validation/match";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertRateLimit(clientKey(request, "create-match"), 30, 60_000);
    const { id } = await params;
    await requireRacha(id);

    const body = await request.json().catch(() => null);
    const parsed = createMatchSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message || "Dados inválidos.", 400);
    }

    await createMatch(id, parsed.data);
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
