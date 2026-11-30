const NEUTRAL_SWATCH = "var(--sf-rule)";

const SWATCH_BY_KEYWORD: Readonly<Record<string, string>> = {
  đen: "#2b2320",
  black: "#2b2320",
  đỏ: "#9a3b26",
  gạch: "#9a3b26",
  red: "#9a3b26",
  xám: "#8a8d8f",
  khói: "#8a8d8f",
  grey: "#8a8d8f",
  gray: "#8a8d8f",
  be: "#d8c6a4",
  sừng: "#d8c6a4",
  beige: "#d8c6a4",
  hổ: "#6b4a2f",
  phách: "#6b4a2f",
  nâu: "#6b4a2f",
  brown: "#6b4a2f",
  tortoise: "#6b4a2f",
  trắng: "#f2f2f0",
  white: "#f2f2f0",
  clear: "#f2f2f0",
  hồng: "#e6b3b8",
  pink: "#e6b3b8",
  vàng: "#dfc04a",
  gold: "#dfc04a",
  xanh: "#2f6f8f",
  blue: "#2f6f8f",
  lá: "#4f8a5b",
  green: "#4f8a5b",
  tím: "#6d4f8f",
  purple: "#6d4f8f",
  bạc: "#c3c7cb",
  silver: "#c3c7cb",
};

function normalize(value: string): string {
  return value.normalize("NFC").toLowerCase();
}

export function swatchColorFor(colorName: string): string {
  const words = normalize(colorName).split(/[^a-zà-ỹ]+/u).filter(Boolean);
  const matched = words.find((word) => word in SWATCH_BY_KEYWORD);
  return matched ? (SWATCH_BY_KEYWORD[matched] ?? NEUTRAL_SWATCH) : NEUTRAL_SWATCH;
}

export function isNeutralSwatch(swatch: string): boolean {
  return swatch === NEUTRAL_SWATCH;
}
