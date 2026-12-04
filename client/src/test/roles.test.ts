import { describe, expect, it } from 'vitest';
import { homeFor } from '@/utils/roles';

describe('role homes', () => {
  it('sends each role to the desk they can use', () => {
    expect(homeFor('DESIGNER')).toBe('/dashboard');
    expect(homeFor('REVIEWER')).toBe('/reviews');
    expect(homeFor('MARKETING')).toBe('/marketing');
    expect(homeFor('SALES')).toBe('/sales');
  });
});
