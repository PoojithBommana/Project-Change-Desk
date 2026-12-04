export const ROLES = ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] as const;
export type Role = (typeof ROLES)[number];

export const DEPARTMENTS = ['MARKETING', 'SALES'] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const IMPACT_TYPES = ['EXPLICIT', 'INFERRED', 'UNCERTAIN'] as const;
export type ImpactType = (typeof IMPACT_TYPES)[number];

export const CHANGE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type ChangeStatus = (typeof CHANGE_STATUSES)[number];

export const COMPARISON_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] as const;
export type ComparisonStatus = (typeof COMPARISON_STATUSES)[number];

export const DECISIONS = ['APPROVED', 'REJECTED'] as const;
export type Decision = (typeof DECISIONS)[number];

export const DOCUMENT_STATUSES = ['EXTRACTED', 'FAILED'] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const COMPARISON_ENGINES = ['MODEL', 'DEVELOPMENT_DIFF'] as const;
export type ComparisonEngine = (typeof COMPARISON_ENGINES)[number];

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENT_CHARS = 200_000;
