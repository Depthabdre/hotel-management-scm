import { z } from 'zod';

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const contactDemoSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .min(2, 'First name must be at least 2 characters'),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required')
    .regex(emailRegex, 'Enter a valid email address'),
  propertyName: z
    .string()
    .trim()
    .min(1, 'Property name is required')
    .min(2, 'Property name must be at least 2 characters'),
});

export type ContactDemoFormData = z.infer<typeof contactDemoSchema>;
