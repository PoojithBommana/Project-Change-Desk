import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ImpactBadge } from '@/components/ImpactBadge';

describe('impact badge', () => {
  it('labels explicit, inferred, and uncertain impacts', () => {
    render(
      <div>
        <ImpactBadge impact="EXPLICIT" />
        <ImpactBadge impact="INFERRED" />
        <ImpactBadge impact="UNCERTAIN" />
      </div>,
    );
    expect(screen.getByText('In the brief')).toBeInTheDocument();
    expect(screen.getByText('Likely effect')).toBeInTheDocument();
    expect(screen.getByText('Needs a check')).toBeInTheDocument();
  });
});
