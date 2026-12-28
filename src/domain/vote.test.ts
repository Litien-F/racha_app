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

  it("calcula a média com notas quebradas", () => {
    const average = averagePlayerVotes([
      { attack: 1.5, speed: 2, defense: 3.5, technique: 1, strength: 2.5 },
      { attack: 2, speed: 3.5, defense: 1.5, technique: 2, strength: 3 },
    ]);
    assert.ok(average);
    assert.equal(average.attributes.attack, 1.75);
    assert.equal(average.attributes.speed, 2.75);
    assert.equal(average.attributes.defense, 2.5);
    assert.equal(average.overall, 2.25);
  });
});
