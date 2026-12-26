import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPlayerSchema, updatePresenceSchema } from "./player";

describe("createPlayerSchema", () => {
  it("aceita jogador com valências de meio ponto", () => {
    const parsed = createPlayerSchema.parse({
      name: "  Caio  ",
      position: "Meia",
      attack: "3.5",
      speed: 4,
      defense: 3,
      technique: 4.5,
      strength: 3,
    });
    assert.equal(parsed.name, "Caio");
    assert.equal(parsed.attack, 3.5);
  });

  it("recusa nome curto, posição inválida e valência fora do passo", () => {
    const base = {
      name: "Caio",
      position: "Meia",
      attack: 3,
      speed: 3,
      defense: 3,
      technique: 3,
      strength: 3,
    };
    assert.equal(createPlayerSchema.safeParse({ ...base, name: "A" }).success, false);
    assert.equal(createPlayerSchema.safeParse({ ...base, position: "Ponta" }).success, false);
    assert.equal(createPlayerSchema.safeParse({ ...base, attack: 3.2 }).success, false);
  });
});

describe("updatePresenceSchema", () => {
  it("aceita apenas booleano", () => {
    assert.equal(updatePresenceSchema.parse({ confirmed: false }).confirmed, false);
    assert.equal(updatePresenceSchema.safeParse({ confirmed: "sim" }).success, false);
  });
});
