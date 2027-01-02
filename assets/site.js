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

/* Hidden scenic flight and a wave-powered canoe ride. */
(() => {
  const scene = document.querySelector('[data-landscape]');
  if (!scene || !window.matchMedia) return;
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const flight = scene.querySelector('[data-flight]');
  const canoe = scene.querySelector('[data-canoe]');
  const status = scene.querySelector('[data-scene-status]');
  let timer = 0;
  const reset = () => {
    clearTimeout(timer);
    scene.classList.remove('is-flying', 'is-surfing');
    flight.disabled = false;
    canoe.disabled = false;
  };
  const play = (kind, movingMessage, stillMessage, duration = 6000) => {
    reset();
    if (document.hidden) return;
    status.textContent = motion.matches ? movingMessage : stillMessage;
    scene.classList.add(kind);
    flight.disabled = true;
    canoe.disabled = true;
    timer = window.setTimeout(reset, (motion.matches ? duration : 3500) + 200);
  };
  flight.addEventListener('click', () => {
    const travel = Math.ceil(scene.getBoundingClientRect().width + 360);
    const duration = Math.round(Math.min(10500, Math.max(7000, travel / 160 * 1000)));
    scene.style.setProperty('--flight-travel', `${travel}px`);
    scene.style.setProperty('--flight-duration', `${duration}ms`);
    play(
      'is-flying',
      'A hidden plane takes the scenic route over the coast.',
      'A small plane appears above the coast.',
      duration
    );
  });
  canoe.addEventListener('click', () => play(
    'is-surfing',
    'A painted wave rolls in and the outrigger catches a short surf ride.',
    'A painted wave appears beneath the outrigger canoe.'
  ));
  scene.addEventListener('animationend', (event) => {
    if (event.animationName === 'minimal-flyby' || event.animationName === 'canoe-surf') reset();
  });
  document.addEventListener('visibilitychange', reset);
  motion.addEventListener('change', reset);
  window.addEventListener('resize', reset, { passive: true });
})();
