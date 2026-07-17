import { z } from "zod";

export const saveRiskFactorSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  weight: z.number().min(0).max(100),
  scaleId: z.uuid(),
});

export const archiveSchema = z.object({ id: z.uuid() });

export const periodSchema = z
  .string()
  .regex(/^\d{4}(-Q[1-4])?$/, "Use a year (2026) or quarter (2026-Q3)");

export const scoreEntitySchema = z.object({
  entityId: z.uuid(),
  period: periodSchema,
  scores: z
    .array(
      z.object({
        factorId: z.uuid(),
        levelId: z.uuid(),
        rationale: z.string().max(2000).optional(),
      }),
    )
    .min(1),
});

export const finalizeAssessmentSchema = z.object({
  assessmentId: z.uuid(),
});

export const saveKriSchema = z.object({
  id: z.uuid().optional(),
  entityId: z.uuid(),
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  unit: z.string().max(50).optional(),
  targetValue: z.number().optional(),
  warnThreshold: z.number().optional(),
  alertThreshold: z.number().optional(),
});

export const addKriValueSchema = z.object({
  kriId: z.uuid(),
  value: z.number(),
  asOfDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().max(500).optional(),
});
