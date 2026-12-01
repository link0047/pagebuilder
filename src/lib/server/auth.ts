import { betterAuth } from "better-auth";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { getRequestEvent } from "$app/server";
import { Pool } from "@neondatabase/serverless";
import { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } from "$app/env/private";
import { sendResetEmail } from "#lib/server/email.ts";

const pool = new Pool({
  connectionString: DATABASE_URL,
  idleTimeoutMillis: 60_000,
});

pool.on("error", (err: Error) => {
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
      const { data, error } = await sendResetEmail(user.email, url, user.name);

      if (error) {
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
