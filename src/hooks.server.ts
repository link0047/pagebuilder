import * as Sentry from "@sentry/sveltekit";
import { redirect } from "@sveltejs/kit";
import { svelteKitHandler } from "better-auth/svelte-kit";
import {
  sequence,
  type Handle,
  type HandleServerError,
} from "@sveltejs/kit/hooks";
import { building, dev } from "$app/env";
import { auth } from "#lib/server/auth.js";
import { securityHandle } from "#lib/security/index.js";
import { attempt } from "#lib/utils/attempt.js";

if (dev) {
  if (!process.listenerCount("unhandledRejection")) {
    process.on("unhandledRejection", (reason) => {
      console.error("Unhandled rejection:", reason);
    });
  }

  if (!process.listenerCount("uncaughtException")) {
    process.on("uncaughtException", (error) => {
      console.error("Uncaught exception:", error);
    });
  }
}

// Everything not listed here requires a logged-in user.
const PUBLIC_ROUTES = ["/(auth)", "/csp-report", "/preview", "/mockup"];

const isPublicRoute = (routeId: string) =>
  PUBLIC_ROUTES.some((p) => routeId === p || routeId.startsWith(`${p}/`));

const authHandle: Handle = async ({ event, resolve }) => {
  const [error, session] = await attempt(
    auth.api.getSession({ headers: event.request.headers })
  );

  if (error) {
    console.error("[auth] getSession failed:", error);
    // Caught here, so it never reaches handleError: report it explicitly
    Sentry.captureException(error, { tags: { area: "auth.getSession" } });
  }

  if (session) {
    event.locals.session = session.session;
    event.locals.user = session.user;
    // Id only (no email or name) so Sentry groups errors by affected user
    Sentry.setUser({ id: session.user.id });
  }

  // route.id is null for remote functions, better-auth's own endpoints, static
  // assets and 404s. Remote functions authenticate themselves via requireAuth().
  const routeId = event.route.id;

  if (routeId !== null && !isPublicRoute(routeId) && !event.locals.user) {
    if (routeId.includes("/api/")) {
      return new Response("Unauthorized", { status: 401 });
    }
    redirect(303, "/login");
  }

  return svelteKitHandler({ event, resolve, auth, building });
};

export const handle = sequence(Sentry.sentryHandle(), sequence(securityHandle, authHandle));

export const handleError: HandleServerError = Sentry.handleErrorWithSentry((input) => {
  const { kind, error, event } = input;

  if (kind === "unknown" || kind === "validation") {
    console.error(
      "SERVER ERROR",
      kind,
      event.url.pathname,
      error,
      "issues" in input ? input.issues : undefined
    );
  }

  // Dev only: surface the real message in the browser instead of "Internal Error".
  if (dev && kind === "unknown") {
    return {
      message: error instanceof Error ? error.message : "Internal Error",
    };
  }

  // Production: a friendly message plus a reference id that matches the Sentry event
  if (kind === "unknown") {
    return {
      message: "Something went wrong on our side.",
      errorId: Sentry.lastEventId() ?? crypto.randomUUID(),
    };
  }
});
