import { contrastRatio } from '../contrast';

describe('contrastRatio', () => {
  it('goes from 1 (same colour) to 21 (black on white)', () => {
    expect(contrastRatio('#1E1E2E', '#1E1E2E')).toBe(1);
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21);
  });

  it('does not depend on the order', () => {
    expect(contrastRatio('#CBA6F7', '#1E1E2E')).toBe(contrastRatio('#1E1E2E', '#CBA6F7'));
  });

  it('matches a known value (#767676 on white is the AA limit, 4.54)', () => {
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
  });
});
