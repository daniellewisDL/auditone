import { z } from "zod";

export const createEngagementSchema = z.object({
  planItemId: z.uuid().nullable().optional(),
  entityId: z.uuid(),
  title: z.string().min(1).max(300),
  leadId: z.string().min(1).nullable().optional(),
  objective: z.string().max(5000).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const updateEngagementSchema = z.object({
  id: z.uuid(),
  title: z.string().min(1).max(300).optional(),
  leadId: z.string().min(1).nullable().optional(),
  objective: z.string().max(5000).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const setPhaseSchema = z.object({
  id: z.uuid(),
  phase: z.enum(["planning", "fieldwork", "reporting", "wrapup"]),
});

export const saveScopeDocSchema = z.object({
  engagementId: z.uuid(),
  text: z.string().max(50000),
  status: z.enum(["draft", "final"]).default("draft"),
});

export const saveRcmRowSchema = z.object({
  id: z.uuid().optional(),
  engagementId: z.uuid(),
  riskDescription: z.string().min(1).max(2000),
  controlDescription: z.string().max(2000).optional(),
  controlType: z.string().max(100).optional(),
  controlFrequency: z.string().max(100).optional(),
  assertion: z.string().max(200).optional(),
  testApproach: z.string().max(2000).optional(),
});

export const deleteRowSchema = z.object({ id: z.uuid() });

export const instantiateWorkProgramSchema = z.object({
  engagementId: z.uuid(),
  templateId: z.uuid(),
});

export const updateStepSchema = z.object({
  id: z.uuid(),
  status: z.enum(["not_started", "in_progress", "complete", "not_applicable"]).optional(),
  assignedTo: z.string().nullable().optional(),
  conclusion: z.string().max(5000).optional(),
});

export const createWorkpaperSchema = z.object({
  engagementId: z.uuid(),
  refNo: z.string().min(1).max(50),
  title: z.string().min(1).max(300),
  stepId: z.uuid().nullable().optional(),
});

export const saveWorkpaperSchema = z.object({
  id: z.uuid(),
  text: z.string().max(100000),
});

export const workpaperIdSchema = z.object({ id: z.uuid() });

export const addReviewNoteSchema = z.object({
  workpaperId: z.uuid(),
  text: z.string().min(1).max(5000),
});

export const clearReviewNoteSchema = z.object({ id: z.uuid() });
