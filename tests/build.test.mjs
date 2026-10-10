import assert from "node:assert/strict";
import { test } from "node:test";
import { readRuntimeConfig, RuntimeConfigError } from "@flowpilot/foundation";

test("the compiled workspace exports usable ESM code", () => {
  assert.deepEqual(
    readRuntimeConfig({ NODE_ENV: "production", LOG_LEVEL: "warn" }),
    {
      nodeEnvironment: "production",
      logLevel: "warn",
    },
  );
});

test("the compiled workspace preserves validation errors", () => {
  assert.throws(
    () => readRuntimeConfig({ NODE_ENV: "invalid" }),
    RuntimeConfigError,
  );
});
