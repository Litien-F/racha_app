import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createPlayerSchema,
  createVoteSchema,
  updatePhotoFocusSchema,
  updatePlayerProfileSchema,
  updatePresenceSchema,
} from "./player";

describe("createPlayerSchema", () => {
  it("aceita jogador com notas inteiras 1, 2 ou 3", () => {
    const parsed = createPlayerSchema.parse({
      name: "  Caio  ",
      position: "Meia",
      attack: "1",
      speed: 2,
      defense: 3,
      technique: "2",
      strength: 1,
    });
    assert.equal(parsed.name, "Caio");
    assert.equal(parsed.attack, 1);
    assert.equal(parsed.speed, 2);
    assert.equal(parsed.defense, 3);
  });

  it("recusa nome curto, posição inválida e nota fora de 1, 2 ou 3", () => {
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
    assert.equal(createPlayerSchema.safeParse({ ...base, attack: 3.5 }).success, false);
    assert.equal(createPlayerSchema.safeParse({ ...base, attack: "3,5" }).success, false);
    assert.equal(createPlayerSchema.safeParse({ ...base, attack: "1.5" }).success, false);
    assert.equal(createPlayerSchema.safeParse({ ...base, attack: 4 }).success, false);
    assert.equal(createPlayerSchema.safeParse({ ...base, attack: 5 }).success, false);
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

describe("updatePlayerProfileSchema", () => {
  it("aceita nome e posição", () => {
    const parsed = updatePlayerProfileSchema.parse({ name: "  Caio  ", position: "Atacante" });
    assert.equal(parsed.name, "Caio");
    assert.equal(parsed.position, "Atacante");
  });

  it("recusa nome curto e posição inválida", () => {
    assert.equal(updatePlayerProfileSchema.safeParse({ name: "A", position: "Meia" }).success, false);
    assert.equal(updatePlayerProfileSchema.safeParse({ name: "Caio", position: "Ponta" }).success, false);
  });
});

describe("createVoteSchema", () => {
  const voterPlayerId = "64b0f2c8a1b2c3d4e5f60718";
  const attrs = { attack: 4, speed: 3, defense: 5, technique: 4, strength: 3 };

  it("aceita voto com jogador da lista e notas inteiras", () => {
    const parsed = createVoteSchema.parse({ voterPlayerId, ...attrs });
    assert.equal(parsed.voterPlayerId, voterPlayerId);
    assert.equal(parsed.attack, 4);
  });

  it("recusa voto anônimo, nome livre e nota quebrada", () => {
    assert.equal(createVoteSchema.safeParse({ anonymous: true, ...attrs }).success, false);
    assert.equal(createVoteSchema.safeParse({ voterName: "Ana", ...attrs }).success, false);
    assert.equal(createVoteSchema.safeParse({ voterPlayerId, ...attrs, attack: 1.5 }).success, false);
    assert.equal(createVoteSchema.safeParse({ voterPlayerId, ...attrs, attack: "3,5" }).success, false);
    assert.equal(createVoteSchema.safeParse({ voterPlayerId, ...attrs, attack: 6 }).success, false);
    assert.equal(createVoteSchema.safeParse({ voterPlayerId: "", ...attrs }).success, false);
  });
});
