import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseModelJson, validateAiChanges } from '../services/aiValidation';
import { buildDevelopmentDiff } from '../services/developmentDiff';
import { AppError } from '../utils/AppError';

function readSample(name: string) {
  const candidates = [
    path.resolve(process.cwd(), '../sample-documents', name),
    path.resolve(process.cwd(), 'sample-documents', name),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return fs.readFileSync(candidate, 'utf8');
  }
  throw new Error(`Missing ${name}`);
}

const oldText = readSample('alpha-v1.txt');
const newText = readSample('alpha-v2.txt');

const validChange = {
  fieldName: 'Entrance facade',
  oldValue: 'limestone',
  newValue: 'terracotta',
  oldEvidence: 'Entrance facade: limestone',
  newEvidence: 'Entrance facade: terracotta',
  affectedDepartments: ['MARKETING'],
  suggestedAction: 'Update marketing brochures and project images.',
  impactType: 'INFERRED',
  confidence: 0.95,
};

describe('AI response validation', () => {
  it('parses a valid mocked model response and keeps grounded changes', () => {
    const raw = parseModelJson(`\`\`\`json\n${JSON.stringify({ changes: [validChange] })}\n\`\`\``);
    const changes = validateAiChanges(raw, oldText, newText);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({
      fieldName: 'Entrance facade',
      oldValue: 'limestone',
      newValue: 'terracotta',
      impactType: 'INFERRED',
      confidence: 0.95,
    });
  });

  it('rejects malformed model output', () => {
    expect(() => validateAiChanges({ changes: [{ fieldName: 'Entrance facade' }] }, oldText, newText)).toThrow(AppError);
    expect(() => validateAiChanges({ changes: [{ fieldName: 'Entrance facade' }] }, oldText, newText)).toThrow(/schema/i);
    expect(() => parseModelJson('not json')).toThrow(/valid JSON/i);
  });

  it('rejects changes whose evidence is not in the source documents', () => {
    expect(() =>
      validateAiChanges(
        {
          changes: [{ ...validChange, oldValue: 'marble', oldEvidence: 'Entrance facade: marble' }],
        },
        oldText,
        newText,
      ),
    ).toThrow(/could not be verified/i);
  });

  it('drops unchanged fields and accepts the development diff of the sample briefs', () => {
    const unchanged = validateAiChanges(
      {
        changes: [
          validChange,
          {
            ...validChange,
            fieldName: 'Apartment mix',
            oldValue: '2 and 3 BHK',
            newValue: '2 and 3 BHK',
            oldEvidence: 'Apartment mix: 2 and 3 BHK',
            newEvidence: 'Apartment mix: 2 and 3 BHK',
          },
        ],
      },
      oldText,
      newText,
    );
    expect(unchanged.map((change) => change.fieldName)).toEqual(['Entrance facade']);

    const diff = buildDevelopmentDiff(oldText, newText);
    const accepted = validateAiChanges(diff, oldText, newText);
    expect(accepted.map((change) => change.fieldName).sort()).toEqual(['Clubhouse area', 'Entrance facade', 'Sales gallery opening']);
    expect(accepted.some((change) => change.fieldName === 'Apartment mix')).toBe(false);
    const gallery = accepted.find((change) => change.fieldName === 'Sales gallery opening');
    expect(gallery?.likelyEffect).toMatch(/22 March 2027/);
    expect(gallery?.likelyEffect.toLowerCase()).toMatch(/may/);
    expect(gallery?.likelyEffect).not.toMatch(/%/);
  });

  it('accepts an empty change list when the model reports no differences', () => {
    expect(validateAiChanges({ changes: [] }, oldText, newText)).toEqual([]);
  });

  it('replaces a likely effect that invents a percentage', () => {
    const [change] = validateAiChanges(
      { changes: [{ ...validChange, likelyEffect: 'This may increase site visits by 20%.' }] },
      oldText,
      newText,
    );
    expect(change.likelyEffect).toMatch(/terracotta/);
    expect(change.likelyEffect).not.toMatch(/%/);
  });

  it('keeps a likely effect that names the new value and avoids a percentage', () => {
    const sentence = 'Changing the entrance to terracotta may increase attention in new photography once old images are replaced.';
    const [change] = validateAiChanges({ changes: [{ ...validChange, likelyEffect: sentence }] }, oldText, newText);
    expect(change.likelyEffect).toBe(sentence);
  });

  it('fills a suggested action when the model leaves it blank', () => {
    const [change] = validateAiChanges({ changes: [{ ...validChange, suggestedAction: '' }] }, oldText, newText);
    expect(change.suggestedAction.length).toBeGreaterThan(0);
    expect(change.fieldName).toBe('Entrance facade');
  });
});
