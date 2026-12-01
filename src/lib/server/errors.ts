import { error, isHttpError, isRedirect } from "@sveltejs/kit";

// Wraps a remote function body. HTTP errors and redirects pass through unchanged;
// anything else is logged and returned as a 500 with the label.
export async function withErrors<T>(label: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isHttpError(err) || isRedirect(err)) throw err;
    const message = err instanceof Error ? err.message : String(err);
    console.error(`${label}: ${message}`);
    error(500, `${label}: ${message}`);
  }
}
