import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { periodStart, sortRanking } from "./ranking";

describe("sortRanking", () => {
  it("ordena por gols e desempata por nome, escondendo quem não marcou", () => {
    const rows = sortRanking([
      { playerId: "1", name: "Caio", position: "Meia", goals: 2 },
      { playerId: "2", name: "Andre", position: "Atacante", goals: 2 },
      { playerId: "3", name: "Bruno", position: "Defensor", goals: 0 },
      { playerId: "4", name: "Leo", position: "Meia", goals: 5 },
    ]);
    assert.deepEqual(
      rows.map((row) => row.name),
      ["Leo", "Andre", "Caio"],
    );
  });
});

describe("periodStart", () => {
  it("começa a semana na segunda-feira", () => {
    const wednesday = new Date("2026-12-23T15:00:00");
    const start = periodStart("w", wednesday);
    assert.equal(start.getDay(), 1);
    assert.equal(start.getDate(), 21);
  });
});
