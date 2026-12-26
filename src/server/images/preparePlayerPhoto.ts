import sharp from "sharp";
import { sanitizeImage } from "@/server/images/sanitizeImage";

export async function preparePlayerPhoto(input: { bytes: Uint8Array; declaredMime: string }): Promise<Buffer> {
  const sanitized = await sanitizeImage(input);
  return sharp(sanitized.bytes)
    .resize(360, 480, { fit: "cover", position: "attention" })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();
}
