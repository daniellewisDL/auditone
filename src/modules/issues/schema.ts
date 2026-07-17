import { z } from "zod";

export const saveIssueSchema = z.object({
  id: z.uuid().optional(),
  engagementId: z.uuid().nullable().optional(),
  entityId: z.uuid(),
  title: z.string().min(1).max(300),
  condition: z.string().max(5000).optional(),
  criteria: z.string().max(5000).optional(),
  cause: z.string().max(5000).optional(),
  effect: z.string().max(5000).optional(),
  rootCauseCategory: z.string().max(200).optional(),
  severityLevelId: z.uuid().nullable().optional(),
  recommendation: z.string().max(5000).optional(),
  managementResponse: z.string().max(5000).optional(),
  ownerUserId: z.string().min(1).nullable().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const ISSUE_STATUSES = [
  "draft",
  "issued",
  "in_remediation",
  "evidence_submitted",
  "closed_verified",
  "risk_accepted",
  "reopened",
] as const;
export type IssueStatus = (typeof ISSUE_STATUSES)[number];

export const transitionIssueSchema = z.object({
  id: z.uuid(),
  to: z.enum(ISSUE_STATUSES),
  note: z.string().max(2000).optional(),
});

// Portal-side inputs
export const portalRemediationUpdateSchema = z.object({
  issueId: z.uuid(),
  narrative: z.string().min(1).max(10000),
  markEvidenceSubmitted: z.boolean().default(false),
});

export const portalExtensionRequestSchema = z.object({
  issueId: z.uuid(),
  requestedDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().min(1).max(2000),
});

export const decideExtensionSchema = z.object({
  changeId: z.uuid(),
  approve: z.boolean(),
});

// Team-side remediation comment
export const teamRemediationUpdateSchema = z.object({
  issueId: z.uuid(),
  narrative: z.string().min(1).max(10000),
});
