import { z } from 'zod';

export const SupportClassificationSchema = z.object({
  category: z.enum([
    'billing',
    'technical',
    'account_access',
    'general',
  ]),

  priority: z.enum([
    'low',
    'medium',
    'high',
    'urgent',
  ]),

  sentiment: z.enum([
    'positive',
    'neutral',
    'negative',
  ]),

  summary: z.string().min(1).max(200),

  requires_human: z.boolean(),
}).strict();

export type SupportClassification = z.infer<
  typeof SupportClassificationSchema
>;