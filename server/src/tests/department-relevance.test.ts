import { describe, expect, it } from 'vitest';
import { relevantTo } from '../services/departmentRelevance';

describe('department relevance', () => {
  it('treats gallery dates and clubhouse changes as marketing work even when the model tagged sales', () => {
    expect(relevantTo('MARKETING', { fieldName: 'Sales gallery opening', affectedDepartments: ['SALES'] })).toBe(true);
    expect(relevantTo('MARKETING', { fieldName: 'Clubhouse area', affectedDepartments: ['SALES'] })).toBe(true);
    expect(relevantTo('MARKETING', { fieldName: 'Entrance facade', affectedDepartments: ['MARKETING'] })).toBe(true);
    expect(relevantTo('MARKETING', { fieldName: 'Unit price', affectedDepartments: ['SALES'] })).toBe(false);
  });
});
