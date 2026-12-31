/* Optional portrait movement; the image and all content work without JavaScript. */
(() => {
  const portrait = document.querySelector('[data-portrait]');
  if (!portrait || !window.matchMedia) return;
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
  let frame = 0;
  let point = null;
  const clamp = (value) => Math.max(-1, Math.min(1, value));
  const paint = () => {
    frame = 0;
    const box = portrait.getBoundingClientRect();
    const visible = box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < window.innerHeight;
    const active = motion.matches && visible && point && !document.hidden;
    const x = active ? clamp((point.x - box.left - box.width / 2) / Math.max(window.innerWidth / 2, 1)) : 0;
    const y = active ? clamp((point.y - box.top - box.height / 2) / Math.max(window.innerHeight / 2, 1)) : 0;
    portrait.style.setProperty('--portrait-x', `${x * 3}px`);
    portrait.style.setProperty('--portrait-y', `${y * 3}px`);
    portrait.style.setProperty('--portrait-rx', `${-y * 5}deg`);
    portrait.style.setProperty('--portrait-ry', `${x * 7}deg`);
  };
  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(paint);
  };
  const reset = () => {
    point = null;
    schedule();
  };
  document.addEventListener('pointermove', (event) => {
    if (!motion.matches || event.pointerType === 'touch') return;
    point = { x: event.clientX, y: event.clientY };
    schedule();
  }, { passive: true });
  document.addEventListener('pointerleave', reset);
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('scroll', reset, { passive: true });
  motion.addEventListener('change', reset);
})();
