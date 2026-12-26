import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cardTier, playerOverall } from "./player";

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
