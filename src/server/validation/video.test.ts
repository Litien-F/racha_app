import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createVideoSchema } from "./video";

describe("createVideoSchema", () => {
  it("aceita título, link https e data", () => {
    const parsed = createVideoSchema.parse({
      title: "  Gol  ",
      url: "https://example.com/lance",
      recordedAt: "2026-12-27",
    });
    assert.equal(parsed.title, "Gol");
    assert.equal(parsed.recordedAt, "2026-12-27");
  });

  it("recusa http, javascript, título curto e data inválida", () => {
    assert.equal(
      createVideoSchema.safeParse({ title: "Gol", url: "http://example.com", recordedAt: "2026-12-27" }).success,
      false,
    );
    assert.equal(
      createVideoSchema.safeParse({ title: "Gol", url: "javascript:alert(1)", recordedAt: "2026-12-27" }).success,
      false,
    );
    assert.equal(
      createVideoSchema.safeParse({ title: "A", url: "https://example.com", recordedAt: "2026-12-27" }).success,
      false,
    );
    assert.equal(createVideoSchema.safeParse({ title: "Gol", url: "https://example.com" }).success, false);
    assert.equal(
      createVideoSchema.safeParse({ title: "Gol", url: "https://example.com", recordedAt: "27/12/2026" }).success,
      false,
    );
  });
});
