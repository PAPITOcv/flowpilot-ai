import type { HeadersFunction, MetaFunction } from "react-router";
import type { Route } from "./+types/route";
import { developmentDiagnostic } from "../../diagnostics.server";

export const meta: MetaFunction = () => [
  { title: "FlowPilot AI — C1 diagnostic" },
];
export function loader() {
  return developmentDiagnostic();
}
export const headers: HeadersFunction = ({ loaderHeaders }) => loaderHeaders;

export default function Diagnostic({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>FlowPilot AI — local development diagnostic</h1>
      <p>
        Phase {loaderData.phase}: the React Router scaffold renders on the
        server.
      </p>
      <p>Shopify authentication: {loaderData.shopifyAuthentication}.</p>
      <p>Sessions, webhooks, merchant UI and AI are not implemented.</p>
    </main>
  );
}
