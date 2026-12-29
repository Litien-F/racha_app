import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cardTier,
  clampPhotoFocus,
  formatCardStat,
  playerCardAttributes,
  playerCardOverall,
  playerMatchesQuery,
  parseInitialPlayerAttr,
  playerNameTaken,
  playerOverall,
  stepInitialPlayerAttr,
} from "./player";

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

describe("card stats", () => {
  const initial = { attack: 3, speed: 3, defense: 3, technique: 3, strength: 3 };

  it("usa as notas iniciais quando ainda não há votos", () => {
    const player = { attributes: initial, voteAverage: null };
    assert.deepEqual(playerCardAttributes(player), initial);
    assert.equal(playerCardOverall(player), 3);
  });

  it("usa a média de cada campo e o overall quando há votos", () => {
    const player = {
      attributes: initial,
      voteAverage: {
        voteCount: 2,
        overall: 4.2,
        attributes: { attack: 5, speed: 4, defense: 4, technique: 4, strength: 4 },
      },
    };
    assert.equal(playerCardAttributes(player).attack, 5);
    assert.equal(playerCardOverall(player), 4.2);
    assert.equal(formatCardStat(3.67), "3.7");
    assert.equal(formatCardStat(1.5), "1.5");
    assert.equal(formatCardStat(1.75), "1.8");
  });

  it("aceita só as notas inteiras 1, 2 ou 3 no cadastro", () => {
    assert.equal(parseInitialPlayerAttr(1), 1);
    assert.equal(parseInitialPlayerAttr("2"), 2);
    assert.equal(parseInitialPlayerAttr("3"), 3);
    assert.equal(parseInitialPlayerAttr(3.5), null);
    assert.equal(parseInitialPlayerAttr("3,5"), null);
    assert.equal(parseInitialPlayerAttr("3.5"), null);
    assert.equal(parseInitialPlayerAttr("1,5"), null);
    assert.equal(parseInitialPlayerAttr(4), null);
    assert.equal(parseInitialPlayerAttr(5), null);
    assert.equal(parseInitialPlayerAttr(0), null);
  });

  it("anda de 1 em 1 e trava em 1 e 3", () => {
    assert.equal(stepInitialPlayerAttr(3, 1), 3);
    assert.equal(stepInitialPlayerAttr(3, -1), 2);
    assert.equal(stepInitialPlayerAttr(2, -1), 1);
    assert.equal(stepInitialPlayerAttr(1, -1), 1);
    assert.equal(stepInitialPlayerAttr(1, 1), 2);
    assert.equal(stepInitialPlayerAttr(2, 1), 3);
  });

  it("reconhece nome repetido sem diferenciar maiúsculas", () => {
    assert.equal(playerNameTaken([{ name: "Leo" }], " leo "), true);
    assert.equal(playerNameTaken([{ name: "Leo" }], "Caio"), false);
    assert.equal(playerNameTaken([{ id: "1", name: "Leo" }], "Leo", "1"), false);
    assert.equal(playerNameTaken([{ id: "1", name: "Leo" }, { id: "2", name: "Caio" }], "Caio", "1"), true);
  });
});
