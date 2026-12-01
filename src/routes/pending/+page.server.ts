import { redirect } from "@sveltejs/kit";
import { sql } from "#lib/server/database/index.js";
import type { PageServerLoad } from "./$types";

// Where someone lands while their access is pending or after it was removed. Active people don't belong here.
export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.user) redirect(307, "/login");

  const status = (locals.user as { status?: unknown }).status;
  if (status !== "pending" && status !== "denied") redirect(307, "/");

  const [request] = await sql`
    SELECT requested_team, requested_brands FROM user_profiles WHERE user_id = ${locals.user.id}
  `;

  return {
    denied: status === "denied",
    name: locals.user.name ?? "",
    email: locals.user.email,
    requestedTeam: (request?.requested_team as string | null) ?? null,
    requestedBrands: ((request?.requested_brands as string[] | null) ?? []).filter(Boolean),
  };
};
