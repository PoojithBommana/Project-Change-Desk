import { z } from 'zod';
import { DEPARTMENTS, ROLES } from '../constants';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const roleSchema = z.enum(ROLES, { errorMap: () => ({ message: 'Choose a role' }) });

export const refreshSchema = z.object({
  refreshToken: z.string().trim().min(20),
});

export const logoutSchema = z.object({
  refreshToken: z.string().trim().min(20).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(200).transform((value) => value.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
  role: roleSchema,
});

const blankToUndefined = (value: unknown) => (typeof value === 'string' && value.trim() === '' ? undefined : value);

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your name').max(120),
    email: z.string().trim().email('Enter a valid email address').max(200).transform((value) => value.toLowerCase()),
    password: z.string().min(8, 'Password must be at least 8 characters').max(200),
    role: roleSchema,
    organisationId: z.preprocess(blankToUndefined, objectIdSchema.optional()),
    organisationName: z.preprocess(blankToUndefined, z.string().trim().min(2, 'Enter an organisation name').max(120).optional()),
  })
  .superRefine((value, context) => {
    if (!value.organisationId && !value.organisationName) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'Choose an organisation or enter a new name', path: ['organisationName'] });
    }
  });

export const projectIdParamSchema = z.object({
  projectId: objectIdSchema,
});

export const documentParamSchema = z.object({
  projectId: objectIdSchema,
  documentId: objectIdSchema,
});

export const comparisonParamSchema = z.object({
  comparisonId: objectIdSchema,
});

export const changeParamSchema = z.object({
  changeId: objectIdSchema,
});

export const notificationParamSchema = z.object({
  notificationId: objectIdSchema,
});

const projectCode = z
  .string()
  .trim()
  .min(2)
  .max(40)
  .regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers, and hyphens');

export const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(120),
  projectCode,
  description: z.string().trim().max(2000).optional().default(''),
});

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    projectCode: projectCode.optional(),
    description: z.string().trim().max(2000).optional(),
  })
  .refine((value) => value.name !== undefined || value.projectCode !== undefined || value.description !== undefined, {
    message: 'No changes were provided',
  });

export const projectQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
});

export const compareSchema = z
  .object({
    oldVersionId: objectIdSchema,
    newVersionId: objectIdSchema,
  })
  .refine((value) => value.oldVersionId !== value.newVersionId, {
    message: 'Choose two different versions',
  });

export const decisionSchema = z.object({
  comment: z.string().trim().max(2000).optional().default(''),
});

export const changeQuerySchema = z.object({
  projectId: objectIdSchema.optional(),
  department: z.enum(DEPARTMENTS).optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'ALL']).optional(),
  q: z.string().trim().max(200).optional(),
});

export const notificationQuerySchema = z.object({
  unread: z.enum(['true', 'false']).optional(),
});

export const settingsSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    logo: z
      .string()
      .trim()
      .max(500)
      .refine((value) => value === '' || /^https?:\/\//i.test(value), 'Logo must be an http(s) URL')
      .optional(),
    primaryColor: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Use a hex colour such as #0E2744')
      .optional(),
    approvalSettings: z
      .object({
        requireCommentOnReject: z.boolean(),
        notifyDepartmentsOnApproval: z.boolean(),
      })
      .optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.logo !== undefined ||
      value.primaryColor !== undefined ||
      value.approvalSettings !== undefined,
    { message: 'No changes were provided' },
  );
