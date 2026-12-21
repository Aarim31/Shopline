# Performance Optimization: Storefront MVP

## Performance Budgets (from constitution Art VI.1)
- **LCP**: Largest Contentful Paint under 2.5s on a mid-range phone over 4G
- **API p95**: under 300ms for catalog reads, under 800ms for checkout
- **FID**: First Input Delay under 100ms
- **TBT**: Total Blocking Time under 300ms

## CSS Performance

### 1. Efficient Selectors
- Avoid descendant selectors deeper than 3 levels
- Use ID selectors for top-level elements: `#product-grid`
- Use class selectors for reusable components: `.product-card`
- Avoid universal selectors `*` at the top level
- Qualify ID and class selectors: `#nav ul` instead of just `ul`

### 2. CSS Animation Performance
- Use `transform` and `opacity` for animations (GPU-accelerated)
- Avoid animating `width`, `height`, `margin`, `padding` (layout thrashing)
- Use `will-change` property sparingly: `will-change: transform, opacity;`
- Keep animation duration under 300ms for hover effects
- Use `transition-behavior: allow-discrete` for discrete changes

### 3. Hover Effect Performance (from hover-effects.css)
- `.hover-glow` and `.hover-darken` elements use `transform: translate(var(--mx), var(--my))`
- `transform` is GPU-accelerated, no layout thrashing
- `opacity` transitions under 300ms are hardware-accelerated
- `pointerleave` event fades out with `transition: opacity 300ms ease`
- `prefers-reduced-motion` media query disables animations

### 4. Efficient Event Handling
- `pointermove` event fires frequently; limit updates
- Use `requestAnimationFrame` to batch position updates
- Debounce window resize events (not needed for this project)
- Event delegation on parent elements for dynamically added elements

### 5. DOM Updates
- Use `documentFragment` for adding multiple elements
- `innerHTML` is faster for bulk updates, but `createElement` is safer
- Remove event listeners when components unmount (if using framework)
- `textContent` is faster than `innerHTML` for text-only updates

### 6. Media Performance
- Serve images in WebP/AVIF formats (though no images in this project)
- Use `srcset` for responsive images (though no images in this project)
- Compress any SVG icons to minimal file size
- Use system fonts where possible: `system-ui`, `sans-serif`

### 6. Measurement Tools
- Chrome DevTools Performance tab
- `performance.now()` for timing measurements
- `Lighthouse` audit for performance scores
- `web-vitals` library for web vital metrics

## Performance Checklist
- [ ] LCP under 2.5s on mid-range phone over 4G
- [ ] API p95 under 300ms for catalog reads
- [ ] API p95 under 800ms for checkout
- [ ] No layout shift CLS under 0.1
- [ ] First input delay under 100ms
- [ ] No unused CSS rules
- [ ] Hover effects fade out under 300ms
- [ ] No JavaScript main thread blocking > 50ms