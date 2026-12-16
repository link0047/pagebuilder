import * as Sentry from "@sentry/sveltekit";
import { error, isHttpError, isRedirect } from "@sveltejs/kit";

// Wraps a remote function body. HTTP errors and redirects pass through unchanged;
// anything else is logged, reported to Sentry, and returned as a 500 with the label and a reference id.
export async function withErrors<T>(label: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isHttpError(err) || isRedirect(err)) throw err;
    const message = err instanceof Error ? err.message : String(err);
    console.error(`${label}: ${message}`);
    // The 500 below is an HTTP error, so report the original error here
    const eventId = Sentry.captureException(err, { tags: { area: "remote-function", fn: label } });
    // The real message stays in the server log and in Sentry. The browser only gets the label and a reference.
    error(500, `${label}. Something went wrong on our side (ref ${eventId.slice(0, 8)}).`);
  }
}
