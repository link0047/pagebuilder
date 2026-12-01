import * as v from "valibot";

/** The most addresses one check will try. The server stops there, so a build with more is checked in part. */
export const MAX_LINKS = 40;

export const checkLinksSchema = v.object({
  brand: v.pipe(v.string(), v.maxLength(40)),
  hrefs: v.pipe(v.array(v.pipe(v.string(), v.maxLength(2000))), v.maxLength(MAX_LINKS)),
});
