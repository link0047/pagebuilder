import { redirect } from "@sveltejs/kit";
import { can } from "#lib/server/session.ts";
import type { LayoutServerLoad } from "./$types";

// The Library is for reusing sections and templates in a build. Someone who can't edit (a Viewer or Reviewer) has no
// use for it, so any Library address sends them to the builds list before anything is drawn. The rail item is left
// out for them too, so this only catches old links and bookmarks.
export const load: LayoutServerLoad = ({ locals }) => {
  if (!locals.user) redirect(307, "/login");
  if (!can(locals.user as Parameters<typeof can>[0], "edit")) redirect(307, "/builds");
};
