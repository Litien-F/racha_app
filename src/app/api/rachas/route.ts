import { jsonError, AppError } from "@/server/http/errors";
import { createRacha, listRachas } from "@/server/repositories/rachaRepository";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";
import { createRachaSchema } from "@/server/validation/racha";

export async function GET() {
  try {
    const rachas = await listRachas();
    return Response.json({ rachas });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertRateLimit(clientKey(request, "create-racha"), 20, 60_000);
    const body = await request.json().catch(() => null);
    const parsed = createRachaSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message || "Dados inválidos.", 400);
    }

    const racha = await createRacha(parsed.data);
    return Response.json({ racha }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
