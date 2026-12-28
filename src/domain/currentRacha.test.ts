import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveCurrentRachaId } from "./currentRacha";

describe("resolveCurrentRachaId", () => {
  it("usa o racha da rota atual", () => {
    assert.equal(
      resolveCurrentRachaId("6b32d6eda672deebd2113157", "aaaaaaaaaaaaaaaaaaaaaaaa"),
      "6b32d6eda672deebd2113157",
    );
  });

  it("cai no valor recebido quando a rota não traz um racha válido", () => {
    assert.equal(resolveCurrentRachaId(undefined, "6b32d6eda672deebd2113158"), "6b32d6eda672deebd2113158");
    assert.equal(resolveCurrentRachaId("novo", "6b32d6eda672deebd2113158"), "6b32d6eda672deebd2113158");
  });
});
