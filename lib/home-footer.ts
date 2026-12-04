export const DEFAULT_HOME_FOOTER_BACKGROUNDS = [
  "#131d32",
  "#502633",
  "#4e3824",
  "#382b52",
] as const;

export const HOME_FOOTER_HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function toSixDigitHex(color?: string | null): string | null {
  if (!color) return null;
  const trimmed = color.trim().toLowerCase();
  if (!HOME_FOOTER_HEX_COLOR_REGEX.test(trimmed)) return null;
  if (trimmed.length === 4) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return trimmed;
}

export function getDefaultHomeFooterBackground(index: number): string {
  const count = DEFAULT_HOME_FOOTER_BACKGROUNDS.length;
  const safeIndex = ((index % count) + count) % count;
  return DEFAULT_HOME_FOOTER_BACKGROUNDS[safeIndex];
}

export function resolveHomeFooterBackground(
  backgroundColor: string | undefined | null,
  index: number,
): string {
  return toSixDigitHex(backgroundColor) ?? getDefaultHomeFooterBackground(index);
}

function linearizeChannel(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function isLightHexColor(color: string): boolean {
  const hex = toSixDigitHex(color);
  if (!hex) return false;
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  const luminance =
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b);
  return luminance > 0.22;
}
