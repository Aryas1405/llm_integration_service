import { z } from 'zod';

export const SearchDocumentsSchema = z.object({
  query: z.string().trim().min(2).max(200),

  limit: z.number().int().min(1).max(10).default(5),
}).strict();

export type SearchDocumentsInput = z.infer<
  typeof SearchDocumentsSchema
>;