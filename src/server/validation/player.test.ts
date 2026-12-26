import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPlayerSchema, createVoteSchema, updatePhotoFocusSchema, updatePresenceSchema } from "./player";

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

describe("updatePhotoFocusSchema", () => {
  it("aceita foco entre 0 e 100", () => {
    assert.equal(updatePhotoFocusSchema.parse({ photoX: 40, photoY: 62 }).photoX, 40);
    assert.equal(updatePhotoFocusSchema.safeParse({ photoX: -1, photoY: 50 }).success, false);
  });
});

describe("createVoteSchema", () => {
  const attrs = { attack: 4, speed: 3, defense: 5, technique: 4, strength: 3 };

  it("aceita voto anônimo e voto com nome", () => {
    assert.equal(createVoteSchema.parse({ anonymous: true, ...attrs }).anonymous, true);
    assert.equal(createVoteSchema.parse({ anonymous: false, voterName: "  Ana  ", ...attrs }).voterName, "Ana");
  });

  it("exige nome quando o voto não é anônimo", () => {
    assert.equal(createVoteSchema.safeParse({ anonymous: false, voterName: "", ...attrs }).success, false);
    assert.equal(createVoteSchema.safeParse({ anonymous: false, ...attrs, attack: 6 }).success, false);
  });
});
