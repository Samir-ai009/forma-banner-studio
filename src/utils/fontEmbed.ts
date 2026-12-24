const GOOGLE_FONTS_CSS_URL =
  'https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;0,800;1,400;1,600&family=Space+Grotesk:wght@400;500;600;700&family=Syne:wght@400;500;600;700;800&display=swap';

let cached: Promise<string> | null = null;

export function getFontEmbedCss(): Promise<string> {
  if (!cached) {
    cached = fetch(GOOGLE_FONTS_CSS_URL)
      .then((res) => (res.ok ? res.text() : ''))
      .catch(() => '');
  }
  return cached;
}
