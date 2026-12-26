import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createVideoSchema } from "./video";

describe("createVideoSchema", () => {
  it("aceita título e link https", () => {
    const parsed = createVideoSchema.parse({ title: "  Gol  ", url: "https://example.com/lance" });
    assert.equal(parsed.title, "Gol");
  });

  it("recusa http, javascript e título curto", () => {
    assert.equal(createVideoSchema.safeParse({ title: "Gol", url: "http://example.com" }).success, false);
    assert.equal(createVideoSchema.safeParse({ title: "Gol", url: "javascript:alert(1)" }).success, false);
    assert.equal(createVideoSchema.safeParse({ title: "A", url: "https://example.com" }).success, false);
  });
});
