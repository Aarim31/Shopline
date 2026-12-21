/**
 * Hover glow effect: localized glow/darken following pointer within element
 * Applies to all interactive elements (buttons, links, cards, icons)
 * 
 * Features:
 * - Pointer-following glow/darken via CSS variables --mx and --my
 * - Fades out under 300ms when pointer leaves
 * - :focus-visible indicator for keyboard accessibility
 * - @media (hover: none) gives brief :active press effect for touch
 * - @media (prefers-reduced-motion: reduce) gives static highlight, no animation
 * - No effect on [disabled] buttons
 * - No layout shift, text stays readable
 */

document.addEventListener('DOMContentLoaded', function() {
  // Set up hover effects for all interactive elements
  const interactiveElements = document.querySelectorAll(
    'button:not([disabled]), a:not([disabled]), .card:not([disabled]), .icon:not([disabled]), .offer-badge:not([disabled])'
  );
  
  interactiveElements.forEach(element => {
    // Create glow element
    const glowElement = document.createElement('div');
    glowElement.className = 'hover-glow';
    glowElement.style.cssText = `
      position: absolute;
      width: 80px;
      height: 80px;
      border-radius: 50%;
      pointer-events: none;
      transform: translate(0, 0);
      opacity: 0;
      background: radial-gradient(circle at var(--mx) var(--my), rgba(255, 255, 255, 0.4), transparent 70%);
      pointer-events: none;
      z-index: 100;
    };
    element.style.position = 'relative';
    element.appendChild(glowElement);
    
    // Create darken variant element (for light buttons)
    const darkenElement = document.createElement('div');
    darkenElement.className = 'hover-darken';
    darkenElement.style.cssText = `
      position: absolute;
      width: 100%;
      height: 100%;
      pointer-events: none;
      background: rgba(0, 0, 0, 0.3);
      opacity: 0;
      z-index: 100;
    };
    element.appendChild(darkenElement);
    
    let mouseX = 0;
    let mouseY = 0;
    
    element.addEventListener('pointermove', function(e) {
      const rect = element.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // Only apply glow if pointer is within element bounds
      const width = rect.width;
      const height = rect.height;
      const safeX = Math.max(0, Math.min(width, x));
      const safeY = Math.max(0, Math.min(height, y));
      
      mouseX = safeX;
      mouseY = safeY;
      
      glowElement.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
      darkenElement.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
    });
    
    // Fade out when pointer leaves
    element.addEventListener('pointerleave', function() {
      glowElement.style.opacity = '0';
      darkenElement.style.opacity = '0';
    });
    
    // Hover in - fade in
    element.addEventListener('pointerenter', function() {
      glowElement.style.opacity = '1';
      darkenElement.style.opacity = '1';
    });
  });
});