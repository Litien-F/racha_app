import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";
import { AppError } from "../http/errors";
import { sanitizeImage } from "./sanitizeImage";

describe("sanitizeImage", () => {
  it("regrava um PNG válido e remove o arquivo original", async () => {
    const png = await sharp({
      create: { width: 32, height: 32, channels: 3, background: "#224466" },
    })
      .png()
      .toBuffer();

    const result = await sanitizeImage({ bytes: png, declaredMime: "image/png" });
    assert.equal(result.mimeType, "image/png");
    assert.equal(result.width, 32);
    assert.equal(result.height, 32);
    assert.ok(result.size > 0);
  });

  it("recusa SVG disfarçado e MIME divergente", async () => {
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    await assert.rejects(() => sanitizeImage({ bytes: svg, declaredMime: "image/png" }), AppError);

    const png = await sharp({
      create: { width: 8, height: 8, channels: 3, background: "#000000" },
    })
      .png()
      .toBuffer();
    await assert.rejects(() => sanitizeImage({ bytes: png, declaredMime: "image/jpeg" }), AppError);
  });
});
