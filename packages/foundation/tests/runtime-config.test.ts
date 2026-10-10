import { describe, expect, it } from "vitest";
import { readRuntimeConfig, RuntimeConfigError } from "../src/index.js";

describe("runtime configuration", () => {
  it("uses documented defaults for absent settings", () => {
    expect(readRuntimeConfig({})).toEqual({
      nodeEnvironment: "development",
      logLevel: "info",
    });
  });

  it.each(["development", "test", "production"])(
    "accepts NODE_ENV=%s",
    (nodeEnvironment) => {
      expect(
        readRuntimeConfig({ NODE_ENV: nodeEnvironment }).nodeEnvironment,
      ).toBe(nodeEnvironment);
    },
  );

  it.each(["debug", "info", "warn", "error"])(
    "accepts LOG_LEVEL=%s",
    (logLevel) => {
      expect(readRuntimeConfig({ LOG_LEVEL: logLevel }).logLevel).toBe(
        logLevel,
      );
    },
  );

  it.each(["", "Production", " production", "production ", "unknown"])(
    "rejects invalid NODE_ENV=%j instead of silently defaulting",
    (value) => {
      expect(() => readRuntimeConfig({ NODE_ENV: value })).toThrow(
        RuntimeConfigError,
      );
    },
  );

  it.each(["", "INFO", "trace", " info"])(
    "rejects invalid LOG_LEVEL=%j",
    (value) => {
      expect(() => readRuntimeConfig({ LOG_LEVEL: value })).toThrow(
        RuntimeConfigError,
      );
    },
  );

  it("reports the setting name without exposing the rejected value", () => {
    const rejectedValue = "private-value-do-not-log";

    try {
      readRuntimeConfig({ LOG_LEVEL: rejectedValue });
      expect.fail("Invalid configuration must throw.");
    } catch (error) {
      expect(error).toBeInstanceOf(RuntimeConfigError);
      if (!(error instanceof RuntimeConfigError)) {
        throw error;
      }
      expect(error.variable).toBe("LOG_LEVEL");
      expect(error.message).not.toContain(rejectedValue);
      expect(error.stack).not.toContain(rejectedValue);
    }
  });

  it("does not modify its input", () => {
    const environment = Object.freeze({ NODE_ENV: "test", LOG_LEVEL: "warn" });
    readRuntimeConfig(environment);
    expect(environment).toEqual({ NODE_ENV: "test", LOG_LEVEL: "warn" });
  });

  it("does not permit runtime mutation of the returned configuration", () => {
    const config = readRuntimeConfig({ NODE_ENV: "test" });
    expect(Reflect.set(config, "nodeEnvironment", "production")).toBe(false);
    expect(config.nodeEnvironment).toBe("test");
  });
});
