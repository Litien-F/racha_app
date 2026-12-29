import { jsonError, AppError } from "@/server/http/errors";
import { requireRacha } from "@/server/http/requireRacha";
import { confirmTeamDraw, loadLastTeamDraw } from "@/server/draws/confirmTeamDraw";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { createTeamDrawSchema } from "@/server/validation/draw";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const racha = await requireRacha(id);
    const url = new URL(request.url);
    const excludedIds = url.searchParams.getAll("excluded").filter(Boolean);
    const draw = await loadLastTeamDraw(racha, excludedIds);
    return Response.json({ draw });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertRateLimit(clientKey(request, "team-draw"), 30, 60_000);
    const { id } = await params;
    const racha = await requireRacha(id);

    const body = await request.json().catch(() => null);
    const parsed = createTeamDrawSchema.safeParse(body ?? {});
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message || "Dados inválidos.", 400);
    }

    const result = await confirmTeamDraw(racha, parsed.data.excludedIds);
    if ("reasons" in result) {
      return Response.json(
        {
          error: "Não foi possível confirmar o sorteio. As regras não puderam ser cumpridas com o elenco atual.",
          reasons: result.reasons,
        },
        { status: 409 },
      );
    }

    return Response.json({ draw: result.draw }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
