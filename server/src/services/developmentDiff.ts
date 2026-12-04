import type { Department, ImpactType } from '../constants';
import { describeLikelyEffect } from './likelyEffect';

export interface DevelopmentChange {
  fieldName: string;
  oldValue: string;
  newValue: string;
  oldEvidence: string;
  newEvidence: string;
  affectedDepartments: Department[];
  suggestedAction: string;
  likelyEffect: string;
  impactType: ImpactType;
  confidence: number;
}

interface BriefField {
  label: string;
  value: string;
  evidence: string;
}

function parseBrief(text: string): BriefField[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const match = line.match(/^([^:]{2,80}):\s*(.+)$/);
      if (!match) return [];
      const value = match[2].trim().replace(/\.$/, '');
      if (!value) return [];
      return [{ label: match[1].trim(), value, evidence: line }];
    });
}

function classify(label: string, oldValue: string, newValue: string) {
  const haystack = `${label} ${oldValue} ${newValue}`.toLowerCase();
  if (/opening|date|price|cost|gallery|handover|booking/.test(haystack)) {
    return {
      affectedDepartments: ['SALES', 'MARKETING'] as Department[],
      impactType: 'EXPLICIT' as ImpactType,
      confidence: 0.86,
    };
  }
  if (/area|sqm|bhk|mix|unit|apartment/.test(haystack)) {
    return {
      affectedDepartments: ['MARKETING', 'SALES'] as Department[],
      impactType: 'EXPLICIT' as ImpactType,
      confidence: 0.84,
    };
  }
  if (/facade|finish|material|colour|color|lobby|landscape|image/.test(haystack)) {
    return {
      affectedDepartments: ['MARKETING'] as Department[],
      impactType: 'INFERRED' as ImpactType,
      confidence: 0.78,
    };
  }
  return {
    affectedDepartments: ['MARKETING'] as Department[],
    impactType: 'UNCERTAIN' as ImpactType,
    confidence: 0.52,
  };
}

function suggestedAction(label: string, departments: Department[]) {
  const name = label.toLowerCase();
  if (departments.includes('SALES') && departments.includes('MARKETING')) {
    return `Update the ${name} in sales collateral and marketing materials.`;
  }
  if (departments.includes('SALES')) {
    return `Brief the sales team and revise the ${name} in buyer-facing documents.`;
  }
  return `Update marketing materials to reflect the new ${name}.`;
}

export function buildDevelopmentDiff(oldText: string, newText: string) {
  const previous = new Map(parseBrief(oldText).map((field) => [field.label.toLowerCase(), field]));
  const next = parseBrief(newText);
  const changes: DevelopmentChange[] = [];

  for (const field of next) {
    const before = previous.get(field.label.toLowerCase());
    if (!before || before.value.toLowerCase() === field.value.toLowerCase()) continue;
    const classification = classify(field.label, before.value, field.value);
    changes.push({
      fieldName: field.label,
      oldValue: before.value,
      newValue: field.value,
      oldEvidence: before.evidence,
      newEvidence: field.evidence,
      affectedDepartments: classification.affectedDepartments,
      suggestedAction: suggestedAction(field.label, classification.affectedDepartments),
      likelyEffect: describeLikelyEffect(field.label, before.value, field.value),
      impactType: classification.impactType,
      confidence: classification.confidence,
    });
  }

  return { changes };
}
