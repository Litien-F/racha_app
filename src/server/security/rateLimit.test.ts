import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AppError } from "@/server/http/errors";
import { assertRateLimit } from "./rateLimit";

describe("assertRateLimit", () => {
  it("bloqueia depois do teto e isola chaves diferentes", () => {
    const keyA = `test-a-${Date.now()}`;
    const keyB = `test-b-${Date.now()}`;
    assertRateLimit(keyA, 2, 60_000);
    assertRateLimit(keyA, 2, 60_000);
    assert.throws(() => assertRateLimit(keyA, 2, 60_000), (error: unknown) => {
      return error instanceof AppError && error.status === 429;
    });
    assert.doesNotThrow(() => assertRateLimit(keyB, 2, 60_000));
  });
});
