import * as Sentry from "@sentry/sveltekit";

/**
 * Sends an error from the browser to Sentry, for the places that catch it and show a message.
 *
 * An error that has a numeric status came back from the server, which has already reported it or
 * meant it (a 403, a 409 conflict), so it is skipped. What is left is a network failure or a bug in
 * the page, which only the browser can see. A cancelled request is skipped too.
 */
export function reportClient(error: unknown, area: string, extra?: Record<string, unknown>): void {
  if (error instanceof DOMException && error.name === "AbortError") return;
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === "number") return;

  Sentry.captureException(error, { tags: { area }, extra });
}

/** A warning for something that stopped or was refused without an error to send, such as a live stream ending. */
export function reportClientMessage(message: string, area: string, extra?: Record<string, unknown>): void {
  Sentry.captureMessage(message, { level: "warning", tags: { area }, extra });
}

/** A short reason for a message: the status and message of a failed request, or the error's own message. */
export function reasonOf(error: unknown): string {
  const failure = error as { status?: unknown; body?: { message?: string }; message?: string } | null;
  const status = typeof failure?.status === "number" ? `${failure.status} ` : "";
  return `${status}${failure?.body?.message ?? failure?.message ?? String(error)}`.slice(0, 200);
}
