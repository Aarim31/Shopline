const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '../../public');
const styleCss = fs.readFileSync(path.join(publicDir, 'style.css'), 'utf8');
const hoverCss = fs.readFileSync(path.join(publicDir, 'hover_effects.css'), 'utf8');

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16));
}

function blend(foregroundRgb, alpha, backgroundRgb) {
  return foregroundRgb.map((channel, index) => (
    Math.round(channel * alpha + backgroundRgb[index] * (1 - alpha))
  ));
}

function relativeLuminance(rgb) {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(foregroundRgb, backgroundRgb) {
  const a = relativeLuminance(foregroundRgb);
  const b = relativeLuminance(backgroundRgb);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

const WHITE = hexToRgb('#ffffff');
const CARD_SURFACE = hexToRgb('#0f1a2e');
const PRIMARY = hexToRgb('#1d4ed8');
const LIGHT_CONTROL = hexToRgb('#dbe4f0');
const DARKEN = hexToRgb('#0f172a');
const OFFER_BG = hexToRgb('#171207');
const AMBER = hexToRgb('#f59e0b');
const PAGE_BG = hexToRgb('#050811');

describe('WCAG 2.1 AA colour contrast for UI palette and hover spotlight (SC-009 / T071)', () => {
  test.each([
    ['body text on page background', '#e8eef9', '#050811', 4.5],
    ['body text on card surface', '#e8eef9', '#0f1a2e', 4.5],
    ['muted text on page background', '#9fb0c8', '#050811', 4.5],
    ['muted text on card surface', '#9fb0c8', '#0f1a2e', 4.5],
    ['input text on input background', '#e8eef9', '#0a1220', 4.5],
    ['links on card surface', '#7db7ff', '#0f1a2e', 4.5],
    ['primary button text', '#ffffff', '#1d4ed8', 4.5],
    ['primary hover/dark text', '#ffffff', '#1e3a8a', 4.5],
    ['light secondary button text', '#0b1b34', '#dbe4f0', 4.5],
    ['error text on card surface', '#f87171', '#0f1a2e', 4.5],
    ['success text on card surface', '#4ade80', '#0f1a2e', 4.5],
    ['sale badge', '#ffffff', '#b91c1c', 4.5],
    ['savings badge', '#fde68a', '#78350f', 4.5],
    ['offer heading on offer panel', '#fde68a', '#171207', 4.5],
    ['sale price on card surface', '#fca5a5', '#0f1a2e', 4.5],
    ['price change note on card surface', '#fbbf24', '#0f1a2e', 4.5],
    ['active status badge', '#dcfce7', '#14532d', 4.5],
    ['out of stock status badge', '#fde68a', '#78350f', 4.5],
    ['removed status badge', '#fecaca', '#7f1d1d', 4.5],
    ['removed cart item notice', '#fecaca', '#2a1115', 4.5],
    ['seller denied panel', '#fecaca', '#2a1115', 4.5],
    ['toast text', '#e8eef9', '#14223a', 4.5],
    ['toast error text', '#ffffff', '#b91c1c', 4.5],
    ['focus ring on page background', '#7dd3fc', '#050811', 3],
    ['focus ring on card surface', '#7dd3fc', '#0f1a2e', 3]
  ])('%s meets its WCAG AA threshold', (_label, foreground, background, threshold) => {
    const ratio = contrastRatio(hexToRgb(foreground), hexToRgb(background));
    expect(ratio).toBeGreaterThanOrEqual(threshold);
  });

  test('palette colours used above are actually declared in style.css', () => {
    for (const color of [
      '#050811', '#0a1220', '#0f1a2e', '#14223a', '#e8eef9', '#9fb0c8', '#7db7ff',
      '#1d4ed8', '#1e3a8a', '#dbe4f0', '#0b1b34', '#f87171', '#4ade80', '#b91c1c',
      '#78350f', '#fde68a', '#171207', '#fca5a5', '#fbbf24', '#14532d', '#dcfce7',
      '#7f1d1d', '#fecaca', '#2a1115', '#7dd3fc'
    ]) {
      expect(styleCss.toLowerCase()).toContain(color);
    }
    expect(styleCss).toContain('#ffffff');
  });

  test('dark theme is applied (dark page background, light text, blue-grey surfaces)', () => {
    expect(styleCss).toContain('color-scheme: dark');
    expect(styleCss).toMatch(/--color-bg:\s*#050811/);
    expect(styleCss).toMatch(/--color-text:\s*#e8eef9/);
    expect(styleCss).toMatch(/--color-surface:\s*#0f1a2e/);
  });

  test('hover spotlight tints keep text contrast at WCAG AA (>= 4.5:1) in the brightest (composite) case', () => {
    // Values mirror the declared --spot-color tokens in hover_effects.css.
    expect(hoverCss).toContain('rgba(255, 255, 255, 0.12)');
    expect(hoverCss).toContain('rgba(96, 165, 250, 0.16)');
    expect(hoverCss).toContain('rgba(15, 23, 42, 0.18)');
    expect(hoverCss).toContain('rgba(245, 158, 11, 0.22)');

    const cardGlowBg = blend(hexToRgb('#60a5fa'), 0.16, CARD_SURFACE);
    expect(contrastRatio(hexToRgb('#e8eef9'), cardGlowBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(hexToRgb('#9fb0c8'), cardGlowBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(hexToRgb('#7db7ff'), cardGlowBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(hexToRgb('#fca5a5'), cardGlowBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(hexToRgb('#f87171'), cardGlowBg)).toBeGreaterThanOrEqual(4.5);

    const primaryGlowBg = blend(WHITE, 0.12, PRIMARY);
    expect(contrastRatio(WHITE, primaryGlowBg)).toBeGreaterThanOrEqual(4.5);

    const lightDarkenBg = blend(DARKEN, 0.18, LIGHT_CONTROL);
    expect(contrastRatio(hexToRgb('#0b1b34'), lightDarkenBg)).toBeGreaterThanOrEqual(4.5);

    const offerGlowBg = blend(AMBER, 0.22, OFFER_BG);
    expect(contrastRatio(hexToRgb('#fde68a'), offerGlowBg)).toBeGreaterThanOrEqual(4.5);

    const focusRing = hexToRgb('#7dd3fc');
    // The focus ring uses outline-offset: 2px, so it sits on the surrounding page surface.
    expect(contrastRatio(focusRing, PAGE_BG)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(focusRing, CARD_SURFACE)).toBeGreaterThanOrEqual(3);
    expect(hoverCss).toMatch(/outline-offset:\s*2px/);
    expect(hoverCss).toMatch(/box-shadow:\s*0 0 0 2px #050811/);
  });
});
