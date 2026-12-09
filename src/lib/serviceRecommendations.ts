import { z } from 'zod';

export const serviceRecommendationSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(['service', 'package']),
  name: z.string().min(1).max(200),
  description: z.string().nullable(),
  price: z.number().finite().nonnegative(),
  durationMinutes: z.number().int().nonnegative().nullable(),
  serviceNames: z.array(z.string().min(1).max(160)).max(20),
  rationale: z.string().min(1).max(400),
}).strict();

export const serviceRecommendationsResponseSchema = z.object({
  summary: z.string().min(1).max(300),
  recommendations: z.array(serviceRecommendationSchema).max(4),
}).strict();

export type ServiceRecommendation = z.infer<typeof serviceRecommendationSchema>;
export type ServiceRecommendationsResponse = z.infer<typeof serviceRecommendationsResponseSchema>;