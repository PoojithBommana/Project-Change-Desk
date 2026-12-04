import { z } from 'zod';
import { DEPARTMENTS, IMPACT_TYPES } from '../constants';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';
import { normalizeText, textContains } from '../utils/text';
import { describeLikelyEffect, usableLikelyEffect } from './likelyEffect';

const changeSchema = z.object({
  fieldName: z.string().trim().min(1).max(200),
  oldValue: z.string().trim().min(1).max(2000),
  newValue: z.string().trim().min(1).max(2000),
  oldEvidence: z.string().trim().min(1).max(2000),
  newEvidence: z.string().trim().min(1).max(2000),
  affectedDepartments: z.array(z.enum(DEPARTMENTS)).min(1).max(2),
  suggestedAction: z.string().trim().min(1).max(1000),
  likelyEffect: z.string().trim().max(500).optional().default(''),
  impactType: z.enum(IMPACT_TYPES),
  confidence: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() !== '' ? Number(value) : value),
    z.number().min(0).max(1),
  ),
});

const payloadSchema = z.object({
  changes: z.array(changeSchema).max(50),
});

export type ValidatedChange = z.infer<typeof changeSchema> & {
  affectedDepartments: Array<(typeof DEPARTMENTS)[number]>;
};

export function parseModelJson(content: string): unknown {
  const trimmed = content.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    throw new AppError(422, 'The AI response was not valid JSON');
  }
}

function defaultAction(fieldName: string, departments: unknown) {
  const name = fieldName.trim() || 'this item';
  const labels = Array.isArray(departments) ? departments.map((item) => String(item).toUpperCase()) : [];
  if (labels.includes('SALES') && labels.includes('MARKETING')) {
    return `Update the ${name.toLowerCase()} in sales collateral and marketing materials.`;
  }
  if (labels.includes('SALES')) {
    return `Brief the sales team and revise the ${name.toLowerCase()} in buyer-facing documents.`;
  }
  return `Update marketing materials to reflect the new ${name.toLowerCase()}.`;
}

function prepareModelPayload(raw: unknown) {
  if (!raw || typeof raw !== 'object' || !('changes' in raw)) return raw;
  const changes = (raw as { changes?: unknown }).changes;
  if (!Array.isArray(changes)) return raw;
  return {
    changes: changes.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const row = item as Record<string, unknown>;
      const action = typeof row.suggestedAction === 'string' ? row.suggestedAction.trim() : '';
      let confidence = row.confidence;
      if (typeof confidence === 'string' && confidence.trim() !== '') confidence = Number(confidence);
      if (typeof confidence === 'number' && confidence > 1 && confidence <= 100) confidence = confidence / 100;
      const impact = typeof row.impactType === 'string' ? row.impactType.trim().toUpperCase() : row.impactType;
      const departments = Array.isArray(row.affectedDepartments)
        ? row.affectedDepartments.map((department) => String(department).trim().toUpperCase())
        : row.affectedDepartments;
      return {
        ...row,
        impactType: impact,
        affectedDepartments: departments,
        confidence,
        suggestedAction: action || defaultAction(String(row.fieldName ?? ''), row.affectedDepartments),
        likelyEffect: typeof row.likelyEffect === 'string' ? row.likelyEffect.trim() : '',
      };
    }),
  };
}

export function validateAiChanges(raw: unknown, oldText: string, newText: string): ValidatedChange[] {
  const parsed = payloadSchema.safeParse(prepareModelPayload(raw));
  if (!parsed.success) {
    logger.warn('ai schema rejected', {
      issues: parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), code: issue.code })),
    });
    throw new AppError(422, 'The AI response did not match the required schema');
  }

  const accepted: ValidatedChange[] = [];
  for (const change of parsed.data.changes) {
    if (normalizeText(change.oldValue) === normalizeText(change.newValue)) continue;
    if (!textContains(oldText, change.oldEvidence) || !textContains(newText, change.newEvidence)) continue;
    if (!textContains(oldText, change.oldValue) || !textContains(newText, change.newValue)) continue;
    if (!textContains(change.oldEvidence, change.oldValue) || !textContains(change.newEvidence, change.newValue)) continue;
    const likelyEffect = usableLikelyEffect(change.likelyEffect, change.newValue)
      ? change.likelyEffect.trim()
      : describeLikelyEffect(change.fieldName, change.oldValue, change.newValue);
    accepted.push({
      ...change,
      likelyEffect,
      affectedDepartments: [...new Set(change.affectedDepartments)],
    });
  }

  if (parsed.data.changes.length > 0 && accepted.length === 0) {
    throw new AppError(422, 'AI results could not be verified against the source documents');
  }

  return accepted;
}
