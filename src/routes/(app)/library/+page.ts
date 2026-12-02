import { redirect } from "@sveltejs/kit";

// The Library opens on its first tab.
export function load() {
  redirect(307, "/library/templates");
}
