import { expect, test } from "vitest";
import { developmentDiagnostic } from "../app/diagnostics.server";

test("C1 exposes only a development diagnostic and explicitly has no authentication", () => {
  const result = developmentDiagnostic();
  expect(result.data).toEqual({
    phase: "C1",
    runtime: process.versions.node,
    shopifyAuthentication: "not-implemented",
  });
  expect(result.init?.headers).toEqual({
    "X-FlowPilot-Diagnostic": "FLOWPILOT_C1_SERVER_MODULE",
    "Cache-Control": "no-store",
  });
  expect(result.data).not.toHaveProperty("session");
});
