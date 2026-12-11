const BRAND = '#85CED1';

function mixHex(color: string, target: string, amount: number): string {
  const channels = [1, 3, 5].map((offset) => {
    const sourceChannel = Number.parseInt(color.slice(offset, offset + 2), 16);
    const targetChannel = Number.parseInt(target.slice(offset, offset + 2), 16);
    return Math.round(sourceChannel + (targetChannel - sourceChannel) * amount)
      .toString(16)
      .padStart(2, '0');
  });

  return `#${channels.join('')}`;
}

export const brandScale = {
  50: mixHex(BRAND, '#FFFFFF', 0.90),
  100: mixHex(BRAND, '#FFFFFF', 0.72),
  200: mixHex(BRAND, '#FFFFFF', 0.54),
  300: mixHex(BRAND, '#FFFFFF', 0.36),
  400: mixHex(BRAND, '#FFFFFF', 0.18),
  500: BRAND,
  600: mixHex(BRAND, '#000000', 0.18),
  700: mixHex(BRAND, '#000000', 0.36),
  800: mixHex(BRAND, '#000000', 0.54),
  900: mixHex(BRAND, '#000000', 0.72),
  950: mixHex(BRAND, '#000000', 0.90),
} as const;

const light = {
  background: {
    primary: '#F8FAFB',
    elevated: '#FFFFFF',
  },
  surface: {
    card: '#FFFFFF',
    input: '#FFFFFF',
    modal: '#FFFFFF',
  },
  text: {
    primary: '#0A2628',
    secondary: '#405759',
    inverse: '#0A2628',
  },
  border: {
    subtle: '#71888A',
    focus: '#135054',
  },
  accent: {
    primary: BRAND,
    muted: '#E2F3F4',
    strong: '#135054',
  },
  status: {
    success: '#17633F',
    successBackground: '#E7F5ED',
    warning: '#72500C',
    warningBackground: '#FFF4D8',
    error: '#B42318',
    errorBackground: '#FDE9E7',
    info: '#135054',
    infoBackground: '#E5F4F4',
  },
  overlay: {
    modal: 'rgba(10, 38, 40, 0.48)',
  },
} as const;

const dark = {
  background: {
    primary: '#0B1214',
    elevated: '#131E21',
  },
  surface: {
    card: '#131E21',
    input: '#1C2B2F',
    modal: '#1C2B2F',
  },
  text: {
    primary: '#EEF7F7',
    secondary: '#B7C7C8',
    inverse: '#081C1E',
  },
  border: {
    subtle: '#657C7F',
    focus: '#A8DFE1',
  },
  accent: {
    primary: '#85CED1',
    muted: '#1E383A',
    strong: '#A8DFE1',
  },
  status: {
    success: '#81D6A9',
    successBackground: '#183629',
    warning: '#F4CC7E',
    warningBackground: '#3A301D',
    error: '#FF958C',
    errorBackground: '#3B2424',
    info: '#A8DFE1',
    infoBackground: '#1E383A',
  },
  overlay: {
    modal: 'rgba(8, 28, 30, 0.72)',
  },
} as const;

export const themeTokens = { light, dark } as const;
export type ThemePalette = (typeof themeTokens)[keyof typeof themeTokens];
export type ThemePreference = 'system' | 'light' | 'dark';
export type ThemeColor =
  | 'text.primary'
  | 'text.secondary'
  | 'text.inverse'
  | 'accent.primary'
  | 'accent.strong'
  | 'status.success'
  | 'status.warning'
  | 'status.error'
  | 'status.info';

export const typography = {
  display: { fontSize: 36, lineHeight: 44, fontWeight: '700' as const },
  h1: { fontSize: 30, lineHeight: 38, fontWeight: '700' as const },
  h2: { fontSize: 24, lineHeight: 32, fontWeight: '700' as const },
  h3: { fontSize: 20, lineHeight: 28, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '700' as const },
} as const;

export const radii = {
  small: 8,
  medium: 14,
  large: 20,
  pill: 999,
} as const;

export function getContrastRatio(foreground: string, background: string): number {
  const luminance = (color: string) => {
    const normalized = color.replace('#', '');
    if (!/^[\da-fA-F]{6}$/.test(normalized)) {
      throw new Error(`Expected a six-digit hex color, received "${color}".`);
    }

    const channels = [0, 2, 4].map((offset) => {
      const value = Number.parseInt(normalized.slice(offset, offset + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });

    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };

  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export function meetsContrastRatio(
  foreground: string,
  background: string,
  minimum: number
): boolean {
  return getContrastRatio(foreground, background) >= minimum;
}
