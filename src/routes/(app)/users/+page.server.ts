import { redirect } from "@sveltejs/kit";
import { can } from "#lib/server/session.ts";
import type { PageServerLoad } from "./$types";

// Managing users is for admins. Anyone else who opens this address goes to the builds list before the page is drawn.
// Every user action is also checked on the server, so this is about where a link or bookmark lands.
export const load: PageServerLoad = ({ locals }) => {
  if (!locals.user) redirect(307, "/login");
  if (!can(locals.user as Parameters<typeof can>[0], "manageUsers")) redirect(307, "/builds");
};
