import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assessDrawFeasibility,
  drawTeams,
  minFieldPlayers,
  playerRatingBand,
  validateDrawnTeams,
} from "./draw";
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

function roster(counts: { fives: number; fours: number; threes: number; extras?: number }): Player[] {
  const list: Player[] = [];
  for (let i = 0; i < counts.fives; i += 1) list.push(player(`A${i}`, 5));
  for (let i = 0; i < counts.fours; i += 1) list.push(player(`B${i}`, 4));
  for (let i = 0; i < counts.threes; i += 1) list.push(player(`C${i}`, 3));
  for (let i = 0; i < (counts.extras ?? 0); i += 1) list.push(player(`D${i}`, 2));
  return list;
}

describe("drawTeams", () => {
  it("exige dois times do formato", () => {
    assert.equal(minFieldPlayers(5), 10);
    assert.equal(minFieldPlayers(7), 14);
  });

  it("classifica a média pelas faixas 5, 4 e 3", () => {
    assert.equal(playerRatingBand(player("x", 5)), 5);
    assert.equal(playerRatingBand(player("x", 4.5)), 5);
    assert.equal(playerRatingBand(player("x", 4.4)), 4);
    assert.equal(playerRatingBand(player("x", 3.5)), 4);
    assert.equal(playerRatingBand(player("x", 3.4)), 3);
    assert.equal(playerRatingBand(player("x", 2.5)), 3);
  });

  it("monta times do tamanho da linha e deixa sobra em aguardando", () => {
    const list = roster({ fives: 4, fours: 4, threes: 4, extras: 0 });
    const result = drawTeams(list, 5, 1);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.teams.length, 2);
    assert.equal(result.teams[0].length, 5);
    assert.equal(result.teams[1].length, 5);
    assert.equal(result.bench.length, 2);
  });

  it("repete o mesmo sorteio com a mesma semente quando ainda não há histórico", () => {
    const list = roster({ fives: 4, fours: 4, threes: 4 });
    const a = drawTeams(list, 5, 3);
    const b = drawTeams(list, 5, 3);
    assert.equal(a.ok, true);
    assert.equal(b.ok, true);
    if (!a.ok || !b.ok) return;
    assert.deepEqual(
      a.teams.map((team) => team.map((item) => item.id).join(",")),
      b.teams.map((team) => team.map((item) => item.id).join(",")),
    );
  });

  it("varia o sorteio quando as notas ficam iguais e a semente muda", () => {
    const list = roster({ fives: 6, fours: 6, threes: 6, extras: 2 });
    const signatures = new Set<string>();
    for (let seed = 1; seed <= 12; seed += 1) {
      const result = drawTeams(list, 5, seed);
      assert.equal(result.ok, true);
      if (!result.ok) return;
      signatures.add(result.teams.map((team) => team.map((item) => item.id).sort().join(",")).join("|"));
    }
    assert.ok(signatures.size > 1);
  });

  it("coloca em cada time um jogador de média 5, um de 4 e um de 3", () => {
    const list = roster({ fives: 4, fours: 4, threes: 4, extras: 3 });
    const result = drawTeams(list, 5, 11);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    for (const team of result.teams) {
      const bands = new Set(team.map(playerRatingBand));
      assert.equal(bands.has(5), true);
      assert.equal(bands.has(4), true);
      assert.equal(bands.has(3), true);
    }
  });

  it("avisa quando faltam jogadores de média 5, 4 ou 3", () => {
    const list = roster({ fives: 1, fours: 4, threes: 5 });
    const result = drawTeams(list, 5, 1);
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.match(result.reasons.join(" "), /média 5/);
  });

  it("no sorteio seguinte, no máximo 2 colegas do time anterior ficam juntos e ninguém repete o número", () => {
    const list = roster({ fives: 5, fours: 5, threes: 5, extras: 5 });
    const first = drawTeams(list, 5, 4);
    assert.equal(first.ok, true);
    if (!first.ok) return;
    assert.equal(first.teams.length, 4);

    const previous = { teams: first.teams.map((team) => team.map((player) => player.id)) };
    const second = drawTeams(list, 5, 21, previous);
    assert.equal(second.ok, true);
    if (!second.ok) return;
    assert.deepEqual(validateDrawnTeams({ teams: second.teams, perTeam: 5, previous }), []);

    second.teams.forEach((team, teamIndex) => {
      previous.teams.forEach((previousTeam) => {
        const overlap = team.filter((player) => previousTeam.includes(player.id)).length;
        assert.ok(overlap <= 2);
      });
      for (const player of team) {
        const last = previous.teams.findIndex((previousTeam) => previousTeam.includes(player.id));
        if (last >= 0) assert.notEqual(last, teamIndex);
      }
    });
  });

  it("avisa quando 2 times tornam as regras de repetição impossíveis", () => {
    const list = roster({ fives: 4, fours: 4, threes: 4 });
    const first = drawTeams(list, 5, 2);
    assert.equal(first.ok, true);
    if (!first.ok) return;
    const previous = { teams: first.teams.map((team) => team.map((player) => player.id)) };
    const reasons = assessDrawFeasibility(list, 5, previous);
    assert.ok(reasons.some((reason) => /2 times/.test(reason)));
    const second = drawTeams(list, 5, 9, previous);
    assert.equal(second.ok, false);
  });
});
