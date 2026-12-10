import { z } from 'astro/zod';

export const projectSchema = z.object({
  title: z.string(),
  company: z.string().optional(),
  caseNote: z.string().optional(),
  oneLiner: z.string(),
  thumbnail: z.string(),
  dashboardUrl: z.string().url().optional(),
  repoUrl: z.string().url().optional(),
  tags: z.array(z.string()),
  order: z.number(),
});

export type Project = z.infer<typeof projectSchema>;
