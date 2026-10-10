import { PassThrough } from "node:stream";
import { renderToPipeableStream } from "react-dom/server";
import {
  ServerRouter,
  isRouteErrorResponse,
  type EntryContext,
} from "react-router";
import { createReadableStreamFromReadable } from "@react-router/node";

// Adapted streaming entry; no Shopify headers or authenticated session are assumed.
export const streamTimeout = 5_000;

export function handleError(error: unknown): void {
  if (isRouteErrorResponse(error) && error.status < 500) return;
  process.stderr.write("C1 diagnostic request failed\n");
}

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  context: EntryContext,
): Promise<Response> {
  return new Promise<Response>((resolve, reject) => {
    const body = new PassThrough();
    const clearTimer = (): void => {
      clearTimeout(timer);
    };
    body.once("end", clearTimer);
    body.once("close", clearTimer);
    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={context} url={request.url} />,
      {
        onAllReady() {
          responseHeaders.set("Content-Type", "text/html; charset=utf-8");
          resolve(
            new Response(createReadableStreamFromReadable(body), {
              status: responseStatusCode,
              headers: responseHeaders,
            }),
          );
          pipe(body);
        },
        onShellError() {
          clearTimer();
          body.destroy();
          reject(new Error("Diagnostic SSR failed"));
        },
        onError() {
          responseStatusCode = 500;
        },
      },
    );
    const timer = setTimeout(() => {
      abort();
    }, streamTimeout + 1_000);
    timer.unref();
  });
}
