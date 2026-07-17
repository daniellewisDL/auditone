import { z } from "zod";
import { ROLES } from "@/lib/permissions";

export const inviteUserSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.email(),
  role: z.enum(ROLES),
  availableHoursPerYear: z.number().int().min(0).max(4000).default(1600),
});

export const updateUserSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(ROLES),
  availableHoursPerYear: z.number().int().min(0).max(4000),
});

const levelSchema = z.object({
  label: z.string().min(1).max(100),
  value: z.number().int().min(0).max(100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

export const saveRiskScaleSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(1).max(200),
  type: z.enum(["likelihood", "impact", "composite"]),
  description: z.string().max(2000).optional(),
  levels: z.array(levelSchema).min(2).max(10),
});

export const saveRatingSchemeSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(1).max(200),
  kind: z.enum(["issue_severity", "engagement_opinion"]),
  description: z.string().max(2000).optional(),
  levels: z
    .array(levelSchema.omit({ value: true }).extend({ description: z.string().max(500).optional() }))
    .min(2)
    .max(10),
});

export const saveTemplateSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(1).max(200),
  type: z.enum(["work_program", "report", "scope_doc"]),
  description: z.string().max(2000).optional(),
  // Shallow v1: template content is a list of step/section titles.
  items: z.array(z.string().min(1).max(500)).min(1).max(100),
});

export const archiveSchema = z.object({ id: z.uuid() });

export const updateOrgSchema = z.object({
  orgName: z.string().min(1).max(200),
});

export const saveAiSettingsSchema = z.object({
  provider: z.enum(["anthropic", "openai", "azure_openai", "ollama"]),
  // Empty string = keep the existing stored key.
  apiKey: z.string().max(500).optional(),
  baseUrl: z.string().max(500).optional(),
  model: z.string().min(1).max(200),
  enabled: z.boolean().default(true),
});
