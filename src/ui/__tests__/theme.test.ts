import { contrastRatio } from '../../core/contrast';
import { applyTheme, colors, LATTE, MOCHA, themed } from '../theme';

const AA = 4.5;

describe.each([
  ['Mocha', MOCHA],
  ['Latte', LATTE],
])('%s palette', (_, p) => {
  it.each([
    ['text', p.text, p.bg],
    ['text on surface', p.text, p.surface],
    ['muted', p.muted, p.bg],
    ['muted on surface', p.muted, p.surface],
    ['accent', p.accent, p.bg],
    ['danger', p.danger, p.bg],
    ['text on accent', p.onAccent, p.accent],
    ['text on danger', p.onDanger, p.danger],
  ])('%s meets AA contrast', (_name, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });
});

it('the live delta is readable on the drive screen', () => {
  expect(contrastRatio(MOCHA.success, MOCHA.surface)).toBeGreaterThanOrEqual(AA);
});

it('rebuilds themed styles when the theme changes', () => {
  const styles = themed(() => ({ root: { backgroundColor: colors.bg } }));
  expect(styles.root.backgroundColor).toBe(MOCHA.bg);
  applyTheme('light');
  expect(styles.root.backgroundColor).toBe(LATTE.bg);
  applyTheme('dark');
  expect(styles.root.backgroundColor).toBe(MOCHA.bg);
});
