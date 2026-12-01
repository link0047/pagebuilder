import * as v from "valibot";
import { uuidSchema } from "#lib/schema/builds.ts";

export const APPROVAL_QUORUMS = ["any", "all"] as const;
export type ApprovalQuorum = (typeof APPROVAL_QUORUMS)[number];

export const MAX_APPROVERS = 20;

export const getBuildReviewSettingsSchema = v.object({ id: uuidSchema });

export const setBuildReviewSettingsSchema = v.object({
  id: uuidSchema,
  requireApproval: v.boolean(),
  approverIds: v.pipe(v.array(v.pipe(v.string(), v.minLength(1), v.maxLength(64))), v.maxLength(MAX_APPROVERS)),
  quorum: v.picklist(APPROVAL_QUORUMS),
  resetOnChange: v.boolean(),
});

export type BuildReviewSettings = {
  requireApproval: boolean;
  approvers: { id: string; name: string }[];
  quorum: ApprovalQuorum;
  resetOnChange: boolean;
};
