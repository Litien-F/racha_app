import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cardTier, clampPhotoFocus, playerMatchesQuery, playerOverall } from "./player";

describe("playerOverall", () => {
  it("calcula a média das cinco valências", () => {
    assert.equal(
      playerOverall({ attack: 3.5, speed: 3.5, defense: 3, technique: 4.5, strength: 3 }),
      3.5,
    );
  });

  it("marca especial a partir de 3.4", () => {
    assert.equal(cardTier(3.4), "special");
    assert.equal(cardTier(3.3), "gold");
  });
});

describe("photo focus and search", () => {
  it("mantém o foco da foto entre 0 e 100", () => {
    assert.equal(clampPhotoFocus(50), 50);
    assert.equal(clampPhotoFocus(-4), 0);
    assert.equal(clampPhotoFocus(140), 100);
  });

  it("filtra jogadores pelo nome ou posição", () => {
    const player = { name: "Caio", position: "Meia" as const };
    assert.equal(playerMatchesQuery(player, "cai"), true);
    assert.equal(playerMatchesQuery(player, "gol"), false);
    assert.equal(playerMatchesQuery(player, "  "), true);
  });
});
