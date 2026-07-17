import { z } from "zod";

export const saveEntitySchema = z.object({
  id: z.uuid().optional(),
  parentId: z.uuid().nullable().optional(),
  type: z.enum(["division", "process", "entity"]),
  name: z.string().min(1).max(300),
  description: z.string().max(5000).optional(),
  ownerName: z.string().max(200).optional(),
  ownerEmail: z.email().optional().or(z.literal("")),
  businessContext: z.string().max(5000).optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const archiveEntitySchema = z.object({ id: z.uuid() });
