import { jsonError } from "@/server/http/errors";
import { sanitizeImage } from "@/server/images/sanitizeImage";
import { assertRateLimit, clientKey } from "@/server/security/rateLimit";

export async function POST(request: Request) {
  try {
    assertRateLimit(clientKey(request, "image-validate"), 20, 60_000);

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "Envie uma imagem." }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const sanitized = await sanitizeImage({
      bytes,
      declaredMime: file.type,
    });

    return Response.json({
      mimeType: sanitized.mimeType,
      width: sanitized.width,
      height: sanitized.height,
      size: sanitized.size,
    });
  } catch (error) {
    return jsonError(error);
  }
}
