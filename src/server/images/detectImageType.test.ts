import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectImageType } from "./detectImageType";

describe("detectImageType", () => {
  it("reconhece JPEG, PNG e WebP pelos bytes iniciais", () => {
    assert.equal(detectImageType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), "image/jpeg");
    assert.equal(
      detectImageType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
      "image/png",
    );
    assert.equal(
      detectImageType(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])),
      "image/webp",
    );
  });

  it("recusa SVG, GIF e arquivo truncado", () => {
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    const gif = Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]);
    assert.equal(detectImageType(svg), null);
    assert.equal(detectImageType(gif), null);
    assert.equal(detectImageType(Uint8Array.from([0xff, 0xd8])), null);
  });
});
