import { describe, expect, it } from 'vitest';
import { serviceRecommendationsResponseSchema } from './serviceRecommendations';

describe('service recommendations response contract', () => {
  it('accepts catalog-backed recommendation details', () => {
    const result = serviceRecommendationsResponseSchema.safeParse({
      summary: 'These options match the requested repair and finish.',
      recommendations: [{
        id: '98eb126e-83af-4f4c-9a9c-a92afc02a556',
        kind: 'service',
        name: 'Nourishing Hair Treatment',
        description: null,
        price: 1200,
        durationMinutes: 45,
        serviceNames: [],
        rationale: 'It is a close match for the requested hair-care result.',
      }],
    });

    expect(result.success).toBe(true);
  });

  it('rejects invalid IDs and negative prices', () => {
    const result = serviceRecommendationsResponseSchema.safeParse({
      summary: 'Suggestion',
      recommendations: [{
        id: 'not-a-database-id',
        kind: 'package',
        name: 'Care Package',
        description: null,
        price: -1,
        durationMinutes: null,
        serviceNames: [],
        rationale: 'A matching option.',
      }],
    });

    expect(result.success).toBe(false);
  });
});