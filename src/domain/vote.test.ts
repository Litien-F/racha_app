import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { averagePlayerVotes } from "./vote";

describe("averagePlayerVotes", () => {
  it("devolve nulo quando ainda não há votos", () => {
    assert.equal(averagePlayerVotes([]), null);
  });

  it("calcula a média das valências e o overall", () => {
    const average = averagePlayerVotes([
      { attack: 5, speed: 4, defense: 3, technique: 4, strength: 4 },
      { attack: 3, speed: 4, defense: 3, technique: 2, strength: 4 },
    ]);
    assert.ok(average);
    assert.equal(average.voteCount, 2);
    assert.equal(average.attributes.attack, 4);
    assert.equal(average.attributes.technique, 3);
    assert.equal(average.overall, 3.6);
  });
});
