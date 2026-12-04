import { describe, expect, it } from 'vitest';
import { outlookFor } from '@/utils/likelyEffect';

describe('marketing outlook', () => {
  it('says what a later gallery opening may change, without a percentage', () => {
    const sentence = outlookFor(
      { fieldName: 'Sales gallery opening', oldValue: '15 March 2027', newValue: '22 March 2027' },
      'MARKETING',
    );
    expect(sentence).toMatch(/22 March 2027/);
    expect(sentence.toLowerCase()).toMatch(/may/);
    expect(sentence).not.toMatch(/%/);
  });

  it('drops a stored sentence that invents a percentage', () => {
    const sentence = outlookFor(
      {
        fieldName: 'Clubhouse area',
        oldValue: '1,200 sqm',
        newValue: '1,350 sqm',
        likelyEffect: 'This may increase enquiries by 12%.',
      },
      'MARKETING',
    );
    expect(sentence).toMatch(/1,350 sqm/);
    expect(sentence).not.toMatch(/%/);
  });
});
