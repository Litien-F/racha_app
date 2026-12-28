import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cardTier,
  clampPhotoFocus,
  formatCardStat,
  playerCardAttributes,
  playerCardOverall,
  playerMatchesQuery,
  parsePlayerAttr,
  playerNameTaken,
  playerOverall,
  isAllowedAttrDraft,
  stepPlayerAttr,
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

  it("lê notas com vírgula ou ponto", () => {
    assert.equal(parsePlayerAttr("1"), 1);
    assert.equal(parsePlayerAttr("1,5"), 1.5);
    assert.equal(parsePlayerAttr("1.5"), 1.5);
    assert.equal(parsePlayerAttr("3,5"), 3.5);
    assert.equal(parsePlayerAttr("3.2"), null);
    assert.equal(parsePlayerAttr("3,3"), null);
    assert.equal(parsePlayerAttr("0,5"), null);
  });

  it("anda de 0,5 em 0,5 e trava em 1 e 5", () => {
    assert.equal(stepPlayerAttr("3", 1), "3,5");
    assert.equal(stepPlayerAttr("3,5", 1), "4");
    assert.equal(stepPlayerAttr("3", -1), "2,5");
    assert.equal(stepPlayerAttr("1", -1), "1");
    assert.equal(stepPlayerAttr("5", 1), "5");
    assert.equal(stepPlayerAttr("3.5", -1), "3");
  });

  it("não aceita rascunho fora do passo de 0,5", () => {
    assert.equal(isAllowedAttrDraft("3"), true);
    assert.equal(isAllowedAttrDraft("3,"), true);
    assert.equal(isAllowedAttrDraft("3,5"), true);
    assert.equal(isAllowedAttrDraft("3.5"), true);
    assert.equal(isAllowedAttrDraft("3,3"), false);
    assert.equal(isAllowedAttrDraft("3.3"), false);
    assert.equal(isAllowedAttrDraft("3.2"), false);
    assert.equal(isAllowedAttrDraft("6"), false);
    assert.equal(isAllowedAttrDraft("0"), false);
  });

  it("reconhece nome repetido sem diferenciar maiúsculas", () => {
    assert.equal(playerNameTaken([{ name: "Leo" }], " leo "), true);
    assert.equal(playerNameTaken([{ name: "Leo" }], "Caio"), false);
  });
});
