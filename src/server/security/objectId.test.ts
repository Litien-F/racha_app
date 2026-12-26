import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AppError } from "../http/errors";
import { parseObjectId } from "./objectId";

describe("parseObjectId", () => {
  it("aceita ObjectId hexadecimal de 24 caracteres", () => {
    const id = parseObjectId("64b7f0c2a1b2c3d4e5f60789");
    assert.equal(id.toHexString(), "64b7f0c2a1b2c3d4e5f60789");
  });

  it("recusa id curto, texto livre e tentativa de injeção", () => {
    assert.throws(() => parseObjectId("123"), AppError);
    assert.throws(() => parseObjectId("../rachas"), AppError);
    assert.throws(() => parseObjectId("zzzzzzzzzzzzzzzzzzzzzzzz"), AppError);
  });
});
