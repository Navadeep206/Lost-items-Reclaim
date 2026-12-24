import { z } from 'zod';

const itemCategories = ['Electronics', 'Bags', 'Keys', 'Clothing', 'Cards', 'Books', 'Other'];

export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(100),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(100),
  })
  .strict();

export const itemSchema = z
  .object({
    type: z.enum(['lost', 'found']),
    title: z.string().trim().min(4).max(90),
    category: z.enum(itemCategories),
    description: z.string().trim().min(10).max(700),
    location: z.string().trim().min(2).max(100),
    occurredAt: z.coerce.date(),
    verificationDetails: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const itemUpdateSchema = itemSchema
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const claimSchema = z
  .object({
    responseDetails: z.string().trim().min(12).max(700),
  })
  .strict();

export const claimDecisionSchema = z
  .object({
    status: z.enum(['meetup', 'approved', 'declined']),
  })
  .strict();

export function parseQuery(query) {
  const filters = z
    .object({
      q: z.string().trim().max(100).optional().default(''),
      type: z.enum(['lost', 'found']).optional(),
      category: z.enum(itemCategories).optional(),
      status: z.enum(['open', 'returned', 'closed']).optional().default('open'),
      location: z.string().trim().min(1).max(100).optional(),
      from: z.coerce.date().optional(),
      to: z.coerce.date().optional(),
      page: z.coerce.number().int().min(1).max(10000).optional().default(1),
      limit: z.coerce.number().int().min(1).max(50).optional().default(12),
    })
    .parse(query);
  if (filters.from && filters.to && filters.from > filters.to) {
    throw new z.ZodError([
      {
        code: 'custom',
        path: ['from'],
        message: 'The start date must be on or before the end date.',
      },
    ]);
  }
  return filters;
}
