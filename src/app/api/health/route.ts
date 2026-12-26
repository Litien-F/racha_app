import { pingMongo } from "@/server/db/mongo";

export async function GET() {
  const mongo = await pingMongo();
  const status = mongo === "ok" ? 200 : 503;

  return Response.json(
    {
      ok: mongo === "ok",
      mongo,
    },
    { status },
  );
}
