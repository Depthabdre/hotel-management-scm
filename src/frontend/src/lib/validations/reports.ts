import { z } from 'zod';

export const reportDateRangeSchema = z
  .object({
    from: z.date({ required_error: 'Start date is required' }),
    to: z.date({ required_error: 'End date is required' }),
  })
  .refine((data) => data.to >= data.from, {
    message: 'End date must be on or after start date',
    path: ['to'],
  })
  .refine((data) => {
    const diffTime = Math.abs(data.to.getTime() - data.from.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 366;
  }, {
    message: 'Date range cannot exceed 366 days',
    path: ['to'],
  })
  .refine((data) => {
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    return data.to <= endOfToday && data.from <= endOfToday;
  }, {
    message: 'Report date range cannot include future dates',
    path: ['to'],
  });

export type ReportDateRangeFormData = z.infer<typeof reportDateRangeSchema>;

export const reportPdfExportSchema = z.object({
  sections: z
    .array(z.enum(['kpis', 'invoices', 'staff', 'trend']))
    .min(1, 'Please select at least one report section to include'),
  by: z.enum(['day', 'week', 'month']),
});

export type ReportPdfExportFormData = z.infer<typeof reportPdfExportSchema>;
