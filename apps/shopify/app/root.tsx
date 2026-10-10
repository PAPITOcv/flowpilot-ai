import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useRouteError,
} from "react-router";

// Adapted from the pinned Shopify template; see LICENSE.md and docs/shopify-c1.md.
export default function App() {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : 500;
  return (
    <html lang="en">
      <head>
        <title>FlowPilot development diagnostic</title>
      </head>
      <body>
        <h1>
          {status === 404
            ? "Route not implemented in C1"
            : "Development diagnostic unavailable"}
        </h1>
      </body>
    </html>
  );
}
