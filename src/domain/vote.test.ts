import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  averagePlayerVotes,
  parseVoteAttr,
  stepVoteAttr,
  voteBlockReason,
} from "./vote";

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

  it("mantém média decimal, sem arredondar para inteiro", () => {
    const average = averagePlayerVotes([
      { attack: 1, speed: 1, defense: 1, technique: 1, strength: 1 },
      { attack: 3, speed: 3, defense: 3, technique: 3, strength: 3 },
    ]);
    assert.ok(average);
    assert.equal(average.attributes.attack, 2);
    assert.equal(average.overall, 2);

    const broken = averagePlayerVotes([
      { attack: 1, speed: 2, defense: 3, technique: 4, strength: 5 },
      { attack: 2, speed: 3, defense: 4, technique: 5, strength: 5 },
      { attack: 2, speed: 2, defense: 3, technique: 3, strength: 4 },
    ]);
    assert.ok(broken);
    assert.equal(broken.attributes.attack, 1.67);
    assert.equal(broken.overall, 3.2);
  });
});

describe("voto inteiro", () => {
  it("aceita só notas inteiras de 1 a 5", () => {
    assert.equal(parseVoteAttr(1), 1);
    assert.equal(parseVoteAttr("5"), 5);
    assert.equal(parseVoteAttr("3"), 3);
    assert.equal(parseVoteAttr(1.5), null);
    assert.equal(parseVoteAttr("3,5"), null);
    assert.equal(parseVoteAttr("3.5"), null);
    assert.equal(parseVoteAttr(0), null);
    assert.equal(parseVoteAttr(6), null);
  });

  it("anda de 1 em 1 e trava em 1 e 5", () => {
    assert.equal(stepVoteAttr(3, 1), 4);
    assert.equal(stepVoteAttr(3, -1), 2);
    assert.equal(stepVoteAttr(1, -1), 1);
    assert.equal(stepVoteAttr(5, 1), 5);
  });
});

describe("voteBlockReason", () => {
  it("exige nome da lista, impede voto em si mesmo e voto repetido", () => {
    assert.equal(voteBlockReason("", "alvo", false), "Selecione o seu nome na lista de jogadores.");
    assert.equal(voteBlockReason("eu", "eu", false), "Você não pode votar em si mesmo.");
    assert.equal(voteBlockReason("eu", "alvo", true), "Você já votou neste jogador.");
    assert.equal(voteBlockReason("eu", "alvo", false), null);
  });
});
