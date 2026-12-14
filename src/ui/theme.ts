import { Platform } from 'react-native';

/**
 * Rice style: Catppuccin Mocha (dark, default) and Latte (light). Bordered
 * panels, 1 px lines, one accent. Red is reserved for danger (very tight
 * bends, off route, errors). Screens only use these tokens, never raw colours.
 */
export interface Palette {
  bg: string;
  /** Second surface: inputs, map frame, note cards. Accent and danger text go on `bg`, where they meet AA. */
  surface: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  danger: string;
  onDanger: string;
  /** Good news (ahead of your best time). */
  success: string;
  /** Routes you can pick but haven't. */
  inactive: string;
  backdrop: string;
}

export const MOCHA: Palette = {
  bg: '#1E1E2E',
  surface: '#181825',
  border: '#45475A',
  text: '#CDD6F4',
  muted: '#A6ADC8',
  accent: '#CBA6F7',
  onAccent: '#11111B',
  danger: '#F38BA8',
  onDanger: '#11111B',
  success: '#A6E3A1',
  inactive: '#7F849C',
  backdrop: '#11111BCC',
};

export const LATTE: Palette = {
  bg: '#EFF1F5',
  surface: '#E6E9EF',
  border: '#BCC0CC',
  text: '#4C4F69',
  muted: '#5C5F77',
  accent: '#8839EF',
  onAccent: '#EFF1F5',
  danger: '#D20F39',
  onDanger: '#EFF1F5',
  success: '#40A02B',
  inactive: '#8C8FA1',
  backdrop: '#4C4F6999',
};

export type Scheme = 'dark' | 'light';
export type ThemeMode = Scheme | 'system';

/**
 * Current palette. Mutated in place by `applyTheme`, so read it at render
 * time (JSX, or styles built with `themed`), never copy values at load time.
 */
export const colors: Palette = { ...MOCHA };

/** The drive screen is always dark, whatever the theme: it must not dazzle at night. */
export const night: Palette = MOCHA;

let scheme: Scheme = 'dark';
let version = 0;

/** Switches the palette. The caller must re-render the tree (App keys it by scheme). */
export function applyTheme(next: Scheme) {
  if (next === scheme) return;
  scheme = next;
  Object.assign(colors, next === 'dark' ? MOCHA : LATTE);
  version++;
}

/**
 * Styles that follow the theme: `const styles = themed(() => StyleSheet.create({...}))`.
 * They are rebuilt on first access after a theme change.
 */
export function themed<T extends object>(make: () => T): T {
  let cache: T | null = null;
  let builtFor = -1;
  return new Proxy({} as T, {
    get(_, key) {
      if (builtFor !== version || !cache) {
        cache = make();
        builtFor = version;
      }
      return (cache as Record<string | symbol, unknown>)[key];
    },
  });
}

/** 8 px grid (4 is the half step, for text that belongs together). */
export const space = { half: 4, s: 8, m: 16, l: 24, xl: 32 } as const;

export const radius = { s: 8, m: 12 } as const;

export const size = { xs: 12, s: 14, m: 16, l: 20, xl: 28 } as const;

/** Minimum touch target. */
export const TOUCH = 44;

/** Data (notes, km, times) is set in the system mono font; everything else in the system sans. */
const MONO = Platform.select({ ios: 'ui-monospace', default: 'monospace' });
/** Android's mono font has no 600 weight and draws it as regular; 700 gives the same look. */
const MONO_STRONG = Platform.select({ ios: '600', default: '700' } as const);

/** Two families (sans, mono) and two weights (400, 600). */
export const font = {
  regular: { fontWeight: '400' },
  strong: { fontWeight: '600' },
  mono: { fontFamily: MONO, fontWeight: '400' },
  monoStrong: { fontFamily: MONO, fontWeight: MONO_STRONG },
} as const;

/** OpenStreetMap vector tiles (OpenFreeMap) matching the current theme. */
export function mapStyle(): string {
  return scheme === 'dark'
    ? 'https://tiles.openfreemap.org/styles/dark'
    : 'https://tiles.openfreemap.org/styles/positron';
}
