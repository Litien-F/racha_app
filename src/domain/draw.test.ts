import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { drawTeams, minFieldPlayers } from "./draw";
import type { Player } from "./player";

function player(id: string, overall: number): Player {
  return {
    id,
    rachaId: "r",
    name: id,
    position: "Meia",
    attributes: { attack: overall, speed: overall, defense: overall, technique: overall, strength: overall },
    confirmed: true,
    photoUrl: "/x",
    photoX: 50,
    photoY: 50,
    voteAverage: null,
  };
}

describe("drawTeams", () => {
  it("exige dois times do formato", () => {
    assert.equal(minFieldPlayers(5), 10);
    assert.equal(minFieldPlayers(7), 14);
  });

  it("monta times do tamanho da linha e deixa sobra em aguardando", () => {
    const list = Array.from({ length: 12 }, (_, index) => player(`P${index}`, 2 + (index % 4) * 0.5));
    const result = drawTeams(list, 5, 1);
    assert.equal(result.teams.length, 2);
    assert.equal(result.teams[0].length, 5);
    assert.equal(result.teams[1].length, 5);
    assert.equal(result.bench.length, 2);
  });

  it("repete o mesmo sorteio com a mesma semente", () => {
    const list = Array.from({ length: 10 }, (_, index) => player(`P${index}`, 1 + index * 0.4));
    const a = drawTeams(list, 5, 3).teams.map((team) => team.map((item) => item.id).join(","));
    const b = drawTeams(list, 5, 3).teams.map((team) => team.map((item) => item.id).join(","));
    assert.deepEqual(a, b);
  });
});
