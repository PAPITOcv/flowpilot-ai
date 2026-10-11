import { expect, test } from "vitest";
import { developmentDiagnostic } from "../app/diagnostics.server";

test("C1 exposes only a development diagnostic and explicitly has no authentication", () => {
  const result = developmentDiagnostic();
  expect(result.data).toEqual({
    shopifyAuthentication: "not-implemented",
  });
  expect(result.init?.headers).toEqual({
    "Cache-Control": "no-store",
  });
  expect(result.data).not.toHaveProperty("session");
});
