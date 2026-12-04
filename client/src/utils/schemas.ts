import { z } from 'zod';
import type { Role } from '@/types/models';

export const roleSchema = z.enum(['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'], { errorMap: () => ({ message: 'Choose a role' }) });

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required').min(8, 'Password must be at least 8 characters'),
  role: roleSchema,
});

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your name').max(120),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(200),
    role: roleSchema,
    organisationId: z.string(),
    organisationName: z.string().trim().max(120),
  })
  .superRefine((value, context) => {
    if (value.organisationId === 'new' && value.organisationName.trim().length < 2) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'Enter the organisation name', path: ['organisationName'] });
    }
    if (!value.organisationId) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'Choose an organisation', path: ['organisationId'] });
    }
  });

export type SignupValues = z.infer<typeof signupSchema> & { role: Role };

export const projectSchema = z.object({
  name: z.string().trim().min(2, 'Enter a project name').max(120),
  projectCode: z
    .string()
    .trim()
    .min(2, 'Enter a project code')
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers, and hyphens'),
  description: z.string().trim().max(2000),
});

export const settingsSchema = z.object({
  name: z.string().trim().min(2, 'Enter the organisation name').max(120),
  logo: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === '' || /^https?:\/\//i.test(value), 'Enter an http(s) logo URL'),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use a hex colour such as #0E2744'),
  requireCommentOnReject: z.boolean(),
  notifyDepartmentsOnApproval: z.boolean(),
});

export type LoginValues = z.infer<typeof loginSchema> & { role: Role };
export type ProjectValues = z.infer<typeof projectSchema>;
export type SettingsValues = z.infer<typeof settingsSchema>;
