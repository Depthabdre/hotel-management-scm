import { z } from 'zod';
import { nightsBetween } from '../utils/dates';

const MAX_RANGE_DAYS = 366;

const rangeFields = {
  from: z.coerce.date(),
  to: z.coerce.date(),
};

const rangeChecks = <T extends { from: Date; to: Date }>(schema: z.ZodType<T>) =>
  schema
    .refine((d) => d.to > d.from, { message: 'to must be after from', path: ['to'] })
    .refine((d) => nightsBetween(d.from, d.to) <= MAX_RANGE_DAYS, {
      message: `Range cannot exceed ${MAX_RANGE_DAYS} days`,
      path: ['to'],
    });

export const reportRangeQuerySchema = rangeChecks(z.object(rangeFields));

export const reportSeriesQuerySchema = rangeChecks(
  z.object({ ...rangeFields, by: z.enum(['day', 'week', 'month']).default('day') }),
);

// Hourly is for the "Today" view only, so the range is held to a couple of days.
const MAX_HOURLY_DAYS = 2;

export const reportHourlySeriesQuerySchema = rangeChecks(
  z.object({ ...rangeFields, by: z.enum(['day', 'week', 'month', 'hour']).default('day') }),
).refine((d) => d.by !== 'hour' || nightsBetween(d.from, d.to) <= MAX_HOURLY_DAYS, {
  message: `Hourly granularity is limited to ${MAX_HOURLY_DAYS} days`,
  path: ['by'],
});

const reportSections = ['kpis', 'invoices', 'staff', 'trend'] as const;

// Accepts one section, repeated params, or a comma-separated list; defaults to all but the trend.
const sectionsQuery = z.preprocess(
  (v) => {
    if (v === undefined) return undefined;
    const items = (Array.isArray(v) ? v : [v])
      .flatMap((s) => (typeof s === 'string' ? s.split(',') : [s]))
      .map((s) => (typeof s === 'string' ? s.trim() : s))
      .filter((s) => s !== '');
    return items.length ? items : undefined;
  },
  z.array(z.enum(reportSections)).default(['kpis', 'invoices', 'staff']),
);

export const reportPdfQuerySchema = rangeChecks(
  z.object({
    ...rangeFields,
    by: z.enum(['day', 'week', 'month']).default('month'),
    sections: sectionsQuery,
  }),
);

export type ReportRangeQuery = z.infer<typeof reportRangeQuerySchema>;
export type ReportSeriesQuery = z.infer<typeof reportSeriesQuerySchema>;
export type ReportHourlySeriesQuery = z.infer<typeof reportHourlySeriesQuerySchema>;
export type ReportPdfQuery = z.infer<typeof reportPdfQuerySchema>;
