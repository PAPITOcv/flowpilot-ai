import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { createRequestHandler, type ServerBuild } from "react-router";

// Scoped DOM types for a fixture-only GET smoke test, not a production server.
export async function smokeReactRouter(
  entry: string,
  path = "/",
): Promise<{ status: number; body: string; headers: Record<string, string> }> {
  if (!path.startsWith("/") || path.startsWith("//"))
    throw new Error("Smoke path must remain local.");
  const loaded: unknown = await import(pathToFileURL(entry).href);
  const handler = createRequestHandler(loaded as ServerBuild, "production");
  const server = createServer((request, response) => {
    void (async () => {
      const result = await handler(
        new Request(`http://127.0.0.1${request.url ?? "/"}`),
      );
      response.writeHead(result.status, Object.fromEntries(result.headers));
      response.end(await result.text());
    })().catch(() => {
      response.writeHead(500);
      response.end("Fixture server failed");
    });
  });
  try {
    await new Promise<void>((done, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", done);
    });
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("No loopback port.");
    const result = await fetch(
      `http://127.0.0.1:${String(address.port)}${path}`,
      {
        signal: AbortSignal.timeout(10_000),
        redirect: "manual",
      },
    );
    return {
      status: result.status,
      body: await result.text(),
      headers: Object.fromEntries(result.headers),
    };
  } finally {
    server.closeAllConnections();
    await new Promise<void>((done) =>
      server.close(() => {
        done();
      }),
    );
  }
}
