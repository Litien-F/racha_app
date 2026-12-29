import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatVideoDate,
  isVideoDate,
  parseVideoDate,
  uniqueSortedDates,
  videoMatchesQuery,
} from "./video";

describe("isVideoDate", () => {
  it("aceita data real no formato AAAA-MM-DD", () => {
    assert.equal(isVideoDate("2026-12-27"), true);
  });

  it("recusa data inválida", () => {
    assert.equal(isVideoDate("27/12/2026"), false);
    assert.equal(isVideoDate("2026-02-31"), false);
    assert.equal(isVideoDate("2026-13-01"), false);
  });
});

describe("parseVideoDate", () => {
  it("usa a data pedida ou o fallback", () => {
    assert.equal(parseVideoDate("2026-12-20", "2026-12-27"), "2026-12-20");
    assert.equal(parseVideoDate("ontem", "2026-12-27"), "2026-12-27");
  });
});

describe("formatVideoDate", () => {
  it("mostra a data no formato brasileiro", () => {
    assert.equal(formatVideoDate("2026-12-07"), "07/12/2026");
  });
});

describe("videoMatchesQuery", () => {
  it("filtra pelo título e ignora busca vazia", () => {
    const video = { title: "Gol de placa" };
    assert.equal(videoMatchesQuery(video, "placa"), true);
    assert.equal(videoMatchesQuery(video, "  GOL "), true);
    assert.equal(videoMatchesQuery(video, "treino"), false);
    assert.equal(videoMatchesQuery(video, "   "), true);
  });
});

describe("uniqueSortedDates", () => {
  it("remove repetidas e ordena da mais recente", () => {
    assert.deepEqual(uniqueSortedDates(["2026-12-01", "2026-12-20", "2026-12-01", "xx"]), [
      "2026-12-20",
      "2026-12-01",
    ]);
  });
});
