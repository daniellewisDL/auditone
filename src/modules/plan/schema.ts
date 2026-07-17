import { z } from "zod";

export const createPlanSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  title: z.string().min(1).max(200),
});

export const savePlanItemSchema = z.object({
  id: z.uuid().optional(),
  planId: z.uuid(),
  entityId: z.uuid().nullable().optional(),
  title: z.string().min(1).max(300),
  type: z.enum(["assurance", "advisory", "follow_up", "other"]).default("assurance"),
  quarter: z.number().int().min(1).max(4).nullable().optional(),
  estimatedHours: z.number().int().min(0).max(100000).default(0),
  rationale: z.string().max(2000).optional(),
});

export const planItemStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(["proposed", "approved", "in_progress", "complete", "deferred", "cancelled"]),
});

export const removePlanItemSchema = z.object({ id: z.uuid() });

export const approvePlanSchema = z.object({
  planId: z.uuid(),
  reason: z.string().min(1).max(500),
});

export const saveAllocationSchema = z.object({
  planItemId: z.uuid(),
  userId: z.string().min(1),
  hours: z.number().min(0).max(10000),
});
