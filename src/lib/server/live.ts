import * as Sentry from "@sentry/sveltekit";

// Keeps the logs of the live queries (the builds list, access requests) readable when the database can't be
// reached, for example while a laptop sleeps or the network is down. Instead of printing the whole error every
// pass, it logs one short line when checks start failing and one when they recover, and it slows the checks down
// to every 30 seconds while they keep failing.

const SLOW_DELAY_MS = 30_000;

/** The error in one line: its message, plus the network code under it (ENOTFOUND, ECONNRESET) when there is one. */
function shortReason(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const cause = (error as { sourceError?: { cause?: { code?: string } }; cause?: { code?: string } })?.sourceError?.cause
    ?? (error as { cause?: { code?: string } })?.cause;
  return cause?.code ? `${message} (${cause.code})` : message;
}

export function watchHealth(label: string) {
  let failures = 0;

  return {
    /** A check worked. Says so once if the ones before it had failed. */
    succeeded() {
      if (failures > 0) console.info(`[live] ${label} is back after ${failures} failed ${failures === 1 ? "check" : "checks"}`);
      failures = 0;
    },
    /** A check failed. Only the first one in a row is logged. */
    failed(error: unknown) {
      failures += 1;
      if (failures === 1) {
        console.error(`[live] ${label} check failed, trying again: ${shortReason(error)}`);
        // Once per run of failures, as a warning: brief database blips are normal
        Sentry.captureException(error, { level: "warning", tags: { area: "live.check", label } });
      }
    },
    /** How long to wait before the next check. */
    delay(normalMs: number): number {
      return failures > 0 ? Math.max(normalMs, SLOW_DELAY_MS) : normalMs;
    },
  };
}
