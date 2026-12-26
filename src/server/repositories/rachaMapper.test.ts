import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ObjectId } from "mongodb";
import { mapRachaDoc } from "./rachaMapper";

describe("mapRachaDoc", () => {
  it("mapeia um racha válido do MongoDB", () => {
    const id = new ObjectId("64b7f0c2a1b2c3d4e5f60789");
    const racha = mapRachaDoc({ _id: id, name: "Pelada de Quarta", format: 7 });
    assert.deepEqual(racha, { id: "64b7f0c2a1b2c3d4e5f60789", name: "Pelada de Quarta", format: 7 });
  });

  it("descarta documento sem formato permitido ou com nome vazio", () => {
    const id = new ObjectId();
    assert.equal(mapRachaDoc({ _id: id, name: "Racha", format: 8 }), null);
    assert.equal(mapRachaDoc({ _id: id, name: "  ", format: 5 }), null);
    assert.equal(mapRachaDoc({ name: "Sem id", format: 5 }), null);
  });
});
