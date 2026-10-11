import { data } from "react-router";
// Non-secret test sentinel stays in private server state, never in the DTO.
// Object.freeze retains this record through the real minification regression.
const diagnostic = Object.freeze({
  sentinel: "FLOWPILOT_C1_SERVER_MODULE",
  publicData: { shopifyAuthentication: "not-implemented" },
});

export function developmentDiagnostic() {
  return data(diagnostic.publicData, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
