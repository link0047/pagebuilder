import { redirect } from "@sveltejs/kit";

// /account has no content of its own. Each section is a page under it, and Profile is the first.
export const load = () => {
  redirect(307, "/account/profile");
};
