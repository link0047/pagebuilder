import * as v from "valibot";
import { uuidSchema } from "#lib/schema/builds.ts";

export const BUILD_VERSION_KINDS = ["created", "earlier", "auto", "manual", "status", "restore"] as const;
export type BuildVersionKind = (typeof BUILD_VERSION_KINDS)[number];

export const MAX_VERSION_NAME_LENGTH = 100;

const versionNumberSchema = v.pipe(v.number(), v.integer(), v.minValue(1));

export const listBuildVersionsSchema = v.object({ id: uuidSchema });

export const getBuildVersionSchema = v.object({ id: uuidSchema, version: versionNumberSchema });

// null clears the name.
export const nameBuildVersionSchema = v.object({
  id: uuidSchema,
  version: versionNumberSchema,
  name: v.nullable(v.pipe(v.string(), v.trim(), v.minLength(1, "Name is required"), v.maxLength(MAX_VERSION_NAME_LENGTH))),
});

export const deleteBuildVersionSchema = v.object({ id: uuidSchema, version: versionNumberSchema });

export const restoreBuildVersionSchema = v.object({
  id: uuidSchema,
  /** The version to bring back. */
  version: versionNumberSchema,
  /** The version the editor is at now, so a restore cannot overwrite someone else's save. */
  baseVersion: versionNumberSchema,
});

export type BuildVersionRow = {
  version: number;
  kind: BuildVersionKind;
  name: string | null;
  summary: string | null;
  status: string | null;
  authorId: string | null;
  authorName: string | null;
  /** ISO time of the last change that row holds. */
  at: string;
  isCurrent: boolean;
};
