import * as v from "valibot";
import { BRAND_IDS } from "#lib/types/builds.types.js";
import { ROLES, TEAMS } from "#lib/types/roles.types.js";

const userId = v.pipe(v.string(), v.minLength(1), v.maxLength(100));

export const setUserRoleSchema = v.object({ userId, role: v.picklist(ROLES) });

export const setUserDetailsSchema = v.object({
  userId,
  team: v.nullable(v.picklist(TEAMS)),
  // A person can work on both brands, or neither.
  brands: v.pipe(v.array(v.picklist(BRAND_IDS)), v.maxLength(BRAND_IDS.length)),
});

// Removing and restoring access are the same switch, so one schema covers both.
export const setUserAccessSchema = v.object({ userId, allowed: v.boolean() });

export const resolveAccessRequestSchema = v.object({
  userId,
  decision: v.picklist(["approve", "deny"]),
  team: v.nullable(v.picklist(TEAMS)),
  brands: v.pipe(v.array(v.picklist(BRAND_IDS)), v.maxLength(BRAND_IDS.length)),
});

export const deleteUserSchema = v.object({ userId });
