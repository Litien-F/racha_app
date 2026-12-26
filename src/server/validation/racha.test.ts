import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createRachaSchema } from "./racha";

describe("createRachaSchema", () => {
  it("aceita nome e formato válidos", () => {
    const parsed = createRachaSchema.parse({ name: "  Pelada  ", format: "7" });
    assert.equal(parsed.name, "Pelada");
    assert.equal(parsed.format, 7);
  });

  it("recusa nome curto e formato fora da lista", () => {
    assert.equal(createRachaSchema.safeParse({ name: "ab", format: 7 }).success, false);
    assert.equal(createRachaSchema.safeParse({ name: "Pelada", format: 8 }).success, false);
  });
});
