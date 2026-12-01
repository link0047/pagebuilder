import * as v from "valibot";
import { brandSchema } from "#lib/schema/builds.ts";

export const searchSchema = v.object({
  q: v.pipe(v.string(), v.trim(), v.minLength(2, "Type at least 2 characters"), v.maxLength(100)),
  brand: v.optional(brandSchema),
  limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(20)))
});
