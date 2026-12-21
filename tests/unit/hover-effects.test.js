const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '../../public');
const hoverCss = fs.readFileSync(path.join(publicDir, 'hover_effects.css'), 'utf8');
const styleCss = fs.readFileSync(path.join(publicDir, 'style.css'), 'utf8');

function ruleBlocks(css) {
  const blocks = [];
  const pattern = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  while ((match = pattern.exec(css)) !== null) {
    blocks.push({ selector: match[1].trim(), body: match[2] });
  }
  return blocks;
}

describe('Hover effects stylesheet (US7)', () => {
  test('all pages load hover_effects.css after style.css', () => {
    const pages = fs.readdirSync(publicDir).filter((file) => file.endsWith('.html'));
    expect(pages.length).toBeGreaterThanOrEqual(8);
    for (const file of pages) {
      const html = fs.readFileSync(path.join(publicDir, file), 'utf8');
      const styleIndex = html.indexOf('href="/style.css"');
      const hoverIndex = html.indexOf('href="/hover_effects.css"');
      expect(styleIndex).toBeGreaterThan(-1);
      expect(hoverIndex).toBeGreaterThan(styleIndex);
    }
  });

  test('uses a pointer-following radial spotlight pseudo-element, not a full-control hover fill (FR-024)', () => {
    expect(hoverCss).toMatch(/::before\s*\{/);
    expect(hoverCss).toMatch(/radial-gradient\(\s*circle at var\(--spot-x\) var\(--spot-y\)/);
    expect(hoverCss).toMatch(/--spot-x:\s*50%/);
    expect(hoverCss).toMatch(/--spot-y:\s*50%/);
    expect(hoverCss).toMatch(/pointer-events:\s*none/);
    expect(hoverCss).toMatch(/z-index:\s*-1/);
  });

  test('effect fades out smoothly in under 300 ms and does not animate layout properties (T071)', () => {
    expect(hoverCss).toMatch(/transition:\s*opacity\s+180ms\s+ease-out/);
    expect(hoverCss).toMatch(/transition:\s*background-color\s+150ms\s+ease-out/);
    const transitionTimes = [...hoverCss.matchAll(/(\d+)ms/g)].map((m) => Number(m[1]));
    expect(transitionTimes.length).toBeGreaterThan(0);
    for (const ms of transitionTimes) expect(ms).toBeLessThan(300);
    expect(hoverCss).not.toMatch(/transition:[^;]*(width|height|margin|padding|top|left)/);
  });

  test('chooses glow for dark/primary controls and darken/tint for light controls (FR-025)', () => {
    expect(hoverCss).toMatch(/\.btn-primary[^{]*\{[^}]*rgba\(255,\s*255,\s*255/);
    expect(hoverCss).toMatch(/\.btn-secondary[^{]*\{[^}]*rgba\(15,\s*23,\s*42/);
    for (const color of ['rgba(96, 165, 250, 0.16)', 'rgba(255, 255, 255, 0.12)', 'rgba(15, 23, 42, 0.18)', 'rgba(245, 158, 11, 0.22)']) {
      expect(hoverCss).toContain(color);
    }
  });

  test('applies consistently to buttons, links, product cards and offer banners (T072)', () => {
    const selectorLists = [...hoverCss.matchAll(/:where\(([\s\S]*?)\)/g)].map((m) => m[1]);
    expect(selectorLists.length).toBeGreaterThan(0);
    const combined = selectorLists.join('\n');
    for (const token of ['a,', 'button,', '.btn-primary', '.btn-secondary', '.product-card', '.offers-section', '.seller-product', '.cart-item']) {
      expect(combined).toContain(token.replace(',', ''));
    }
    expect(hoverCss).toContain('@media (hover: hover) and (pointer: fine)');
  });

  test('disabled buttons have no hover effect (T070)', () => {
    expect(hoverCss).toMatch(/:hover:not\(:disabled\):not\(\[aria-disabled="true"\]\)/);
    const blocks = ruleBlocks(hoverCss);
    const disabledRule = blocks.find((rule) => rule.selector.includes(':disabled::before'));
    expect(disabledRule).toBeDefined();
    expect(disabledRule.selector).toContain('[aria-disabled="true"]::before');
    expect(disabledRule.body).toMatch(/opacity:\s*0\s*!important/);
  });

  test('keyboard focus shows a clear focus indicator independent of hover (T063 / WCAG 2.1 AA)', () => {
    expect(hoverCss).toMatch(/a:focus-visible,\s*button:focus-visible[\s\S]*outline:\s*3px solid #7dd3fc/);
    expect(hoverCss).toMatch(/outline-offset:\s*2px/);
    expect(hoverCss).toMatch(/box-shadow:/);
    const focusBlock = ruleBlocks(hoverCss).find((rule) => rule.selector.includes('a:focus-visible'));
    expect(focusBlock).toBeDefined();
    expect(focusBlock.body).toMatch(/outline:\s*3px solid #7dd3fc/);
    // No rule removes focus outlines without replacing them.
    const allCss = hoverCss + '\n' + styleCss;
    expect(allCss).not.toMatch(/outline:\s*(none|0)(\s*;|\s*})/);
  });

  test('reduced motion simplifies the effect to a static highlight with no animation (T064 / T069)', () => {
    expect(hoverCss).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    const reduceIndex = hoverCss.indexOf('@media (prefers-reduced-motion: reduce)');
    const reduceSection = hoverCss.slice(reduceIndex);
    expect(reduceSection).toMatch(/transition:\s*none\s*!important/);
    expect(reduceSection).toMatch(/animation:\s*none\s*!important/);
    expect(reduceSection).toContain('background: var(--spot-static)');
  });

  test('touch devices get a press highlight via :active and .is-pressed (T065 / T068)', () => {
    expect(hoverCss).toMatch(/@media \(hover: none\)/);
    expect(hoverCss).toMatch(/:active:not\(:disabled\):not\(\[aria-disabled="true"\]\)::before/);
    expect(hoverCss).toMatch(/\.is-pressed:not\(:disabled\):not\(\[aria-disabled="true"\]\)::before/);
  });
});
