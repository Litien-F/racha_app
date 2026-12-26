import { jsonError } from "@/server/http/errors";
import { listRachas } from "@/server/repositories/rachaRepository";

export async function GET() {
  try {
    const rachas = await listRachas();
    return Response.json({ rachas });
  } catch (error) {
    return jsonError(error);
  }
}
