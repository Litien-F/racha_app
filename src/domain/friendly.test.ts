import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { friendlyNamesError, pickTeamFromPool } from "./friendly";
import type { Player, PlayerPosition } from "./player";

function player(id: string, position: PlayerPosition, overall: number): Player {
  return {
    id,
    rachaId: "r",
    name: id,
    position,
    attributes: { attack: overall, speed: overall, defense: overall, technique: overall, strength: overall },
    confirmed: true,
    photoUrl: "/x",
    photoX: 50,
    photoY: 50,
    voteAverage: null,
  };
}

describe("friendlyNamesError", () => {
  it("exige nomes distintos com 2 caracteres", () => {
    assert.equal(friendlyNamesError("A", "Time B"), "Informe o nome dos dois times, com ao menos 2 caracteres.");
    assert.equal(friendlyNamesError("Azul", "azul"), "Os times precisam de nomes diferentes.");
    assert.equal(friendlyNamesError("Azul", "Branco"), "");
  });
});

describe("pickTeamFromPool", () => {
  it("escolhe goleiro, um de cada posição e completa pelos overalls", () => {
    const pool = [
      player("G1", "Goleiro", 3),
      player("D1", "Defensor", 4),
      player("D2", "Defensor", 2),
      player("M1", "Meia", 3.5),
      player("A1", "Atacante", 4.5),
      player("A2", "Atacante", 3),
    ];
    const result = pickTeamFromPool(pool, 5, "Azul");
    assert.ok(!("error" in result));
    if ("error" in result) return;
    assert.equal(result.team[0].position, "Goleiro");
    assert.equal(result.team.filter((item) => item.position !== "Goleiro").length, 5);
    assert.ok(result.team.some((item) => item.id === "D1"));
    assert.ok(result.team.some((item) => item.id === "M1"));
    assert.ok(result.team.some((item) => item.id === "A1"));
  });

  it("recusa lista sem goleiro", () => {
    const result = pickTeamFromPool([player("D1", "Defensor", 3), player("M1", "Meia", 3), player("A1", "Atacante", 3)], 3, "Azul");
    assert.ok("error" in result);
  });
});
