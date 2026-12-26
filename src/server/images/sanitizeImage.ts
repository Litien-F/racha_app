import sharp from "sharp";
import { MAX_IMAGE_BYTES, MAX_IMAGE_EDGE, type AllowedImageMimeType } from "@/domain/image";
import { AppError } from "@/server/http/errors";
import { detectImageType, isAllowedDeclaredMime } from "@/server/images/detectImageType";

export type SanitizedImage = {
  bytes: Buffer;
  mimeType: AllowedImageMimeType;
  width: number;
  height: number;
  size: number;
};

function outputMime(format: string | undefined): AllowedImageMimeType {
  if (format === "png") return "image/png";
  if (format === "webp") return "image/webp";
  return "image/jpeg";
}

export async function sanitizeImage(input: {
  bytes: Uint8Array;
  declaredMime: string;
}): Promise<SanitizedImage> {
  if (input.bytes.byteLength === 0) {
    throw new AppError("Envie uma imagem.", 400);
  }

  if (input.bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new AppError("A imagem deve ter no máximo 5 MB.", 400);
  }

  if (!isAllowedDeclaredMime(input.declaredMime)) {
    throw new AppError("Use uma imagem JPEG, PNG ou WebP.", 400);
  }

  const detected = detectImageType(input.bytes);
  if (!detected || detected !== input.declaredMime) {
    throw new AppError("O arquivo não é uma imagem JPEG, PNG ou WebP válida.", 400);
  }

  try {
    const image = sharp(input.bytes, {
      failOn: "truncated",
      limitInputPixels: 4096 * 4096,
      sequentialRead: true,
    }).rotate();

    const metadata = await image.metadata();
    if (!metadata.width || !metadata.height) {
      throw new AppError("Não foi possível ler essa imagem.", 400);
    }

    const pipeline = image.resize({
      width: MAX_IMAGE_EDGE,
      height: MAX_IMAGE_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    });

    const mimeType = outputMime(metadata.format);
    const bytes =
      mimeType === "image/png"
        ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
        : mimeType === "image/webp"
          ? await pipeline.webp({ quality: 82 }).toBuffer()
          : await pipeline.jpeg({ quality: 85, mozjpeg: true }).toBuffer();

    const sanitized = await sharp(bytes).metadata();

    return {
      bytes,
      mimeType,
      width: sanitized.width ?? metadata.width,
      height: sanitized.height ?? metadata.height,
      size: bytes.byteLength,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("Não foi possível processar essa imagem.", 400);
  }
}
