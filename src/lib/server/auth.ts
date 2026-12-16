import * as Sentry from "@sentry/sveltekit";
import { betterAuth } from "better-auth";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { getRequestEvent } from "$app/server";
import { Pool } from "@neondatabase/serverless";
import { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } from "$app/env/private";
import { sendResetEmail } from "#lib/server/email.ts";
import { attempt } from "#lib/utils/attempt.js";

const pool = new Pool({
  connectionString: DATABASE_URL,
  idleTimeoutMillis: 60_000,
});

pool.on("error", (err: Error) => {
  // Not an error report: idle drops are normal. The breadcrumb shows up on any error that follows.
  Sentry.addBreadcrumb({
    category: "db.pool",
    level: "warning",
    message: err.message || err.name || "idle pool connection dropped",
  });
  console.error(JSON.stringify({
    level: "warn",
    source: "neon-auth-pool",
    message: err.message || err.name || "idle pool connection dropped",
    stack: err.stack,
    time: new Date().toISOString(),
  }));
});

export const auth = betterAuth({
  secret: BETTER_AUTH_SECRET,
  baseURL: BETTER_AUTH_URL,
  database: pool,
  user: {
    additionalFields: {
      // Set in the database or on the Users page, never by the person signing up (input: false).
      // New accounts start as pending until an admin approves them.
      role: { type: "string", required: false, defaultValue: "viewer", input: false },
      status: { type: "string", required: false, defaultValue: "pending", input: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      const [thrown, result] = await attempt(sendResetEmail(user.email, url, user.name));
      if (thrown) {
        // Network failure or similar: report, then let better-auth see it as before
        Sentry.captureException(thrown, { tags: { area: "resend.send", email: "password-reset" } });
        throw thrown;
      }
      const { data, error } = result;

      if (error) {
        // Resend returns errors instead of throwing. No email address or link in the report.
        const reason = error instanceof Error ? error.message : (error as { message?: string }).message ?? String(error);
        Sentry.captureException(error instanceof Error ? error : new Error(`Resend failed: ${reason}`), {
          tags: { area: "resend.send", email: "password-reset" },
        });
        console.error(JSON.stringify({
          level: "error",
          source: "auth-reset-email",
          message: error instanceof Error ? error.message : String(error),
          time: new Date().toISOString(),
        }));
      } else {
        console.log(JSON.stringify({
          level: "info",
          source: "auth-reset-email",
          message: "reset email sent",
          id: data?.id ?? null,
          time: new Date().toISOString(),
        }));
      }
    }
  },
  plugins: [sveltekitCookies(getRequestEvent)]
});
