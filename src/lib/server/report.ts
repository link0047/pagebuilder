import * as Sentry from "@sentry/sveltekit";
import { isHttpError, isRedirect } from "@sveltejs/kit";

/**
 * Sends a caught error to Sentry, tagged with where it happened (filter and alert on the "area" tag).
 * Use it in a catch block that handles the error itself and carries on, because those never reach handleError.
 * HTTP errors and redirects are skipped: they are deliberate answers (404, 423, a redirect), and the ones
 * that matter, such as a failed upload, report themselves where they start.
 * Keep personal data out of `extra`: ids and keys are fine, emails, names and content are not.
 */
export function report(error: unknown, area: string, extra?: Record<string, unknown>): void {
  if (isHttpError(error) || isRedirect(error)) return;
  Sentry.captureException(error, { tags: { area }, extra });
}

/** For a failure that was reported to the server as text, such as one the browser could not recover from. */
export function reportMessage(message: string, area: string, extra?: Record<string, unknown>): void {
  Sentry.captureMessage(message, { level: "warning", tags: { area }, extra });
}
