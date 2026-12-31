/* A small, optional flourish. All content works without JavaScript. */
(() => {
  const stamp = document.querySelector('.sea-stamp');
  if (!stamp || !window.matchMedia) return;
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
  let frame = 0;
  let offset = { x: 0, y: 0 };
  const paint = () => {
    stamp.style.setProperty('--sun-x', `${offset.x}px`);
    stamp.style.setProperty('--sun-y', `${offset.y}px`);
    frame = 0;
  };
  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(paint);
  };
  const reset = () => {
    offset = { x: 0, y: 0 };
    schedule();
  };
  stamp.addEventListener('pointermove', (event) => {
    if (!motion.matches || event.pointerType === 'touch') return;
    const box = stamp.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const clamp = (value) => Math.max(-1, Math.min(1, value));
    offset = {
      x: clamp((event.clientX - box.left) / box.width * 2 - 1) * 7,
      y: clamp((event.clientY - box.top) / box.height * 2 - 1) * 5,
    };
    schedule();
  }, { passive: true });
  stamp.addEventListener('pointerleave', reset);
  motion.addEventListener('change', reset);
})();
