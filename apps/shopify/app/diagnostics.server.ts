import { data } from "react-router";
import { versions } from "node:process";

// Synthetic implementation marker, not a secret or authentication capability.
const serverOnlyMarker = "FLOWPILOT_C1_SERVER_MODULE";

export function developmentDiagnostic() {
  return data(
    {
      phase: "C1",
      runtime: versions.node,
      shopifyAuthentication: "not-implemented",
    },
    {
      headers: {
        "X-FlowPilot-Diagnostic": serverOnlyMarker,
        "Cache-Control": "no-store",
      },
    },
  );
}
