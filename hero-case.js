const casing = document.querySelector('.hx__case');
const hitArea = casing?.querySelector('.hx__case-hit');
const opening = casing?.querySelector('.hx__case-opening');
const lamp = casing?.querySelector('#heroCaseLamp');

if (hitArea && opening) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const size = casing.viewBox.baseVal.width;
  const columns = 80;
  const tile = size / columns;
  const openRadius = 13;
  const target = { x: 0, y: 0, radius: 0 };
  const current = { ...target };
  let raf = 0;
  let last = 0;

  const hash = (x, y) => {
    const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return value - Math.floor(value);
  };
  const edgeNoise = Array.from({ length: columns }, (_, y) =>
    Array.from({ length: columns }, (_, x) =>
      2 * (0.67 * hash(Math.floor(x / 3), Math.floor(y / 3)) + 0.33 * hash(x, y) - 0.5)
    )
  );

  const draw = () => {
    const { x, y, radius } = current;
    if (radius === 0) {
      opening.removeAttribute('d');
      return;
    }
    lamp?.setAttribute('gradientTransform', `translate(${x * tile} ${y * tile})`);
    const reach = radius + 1;
    const left = Math.max(0, Math.floor(x - reach));
    const right = Math.min(columns - 1, Math.floor(x + reach));
    const top = Math.max(0, Math.floor(y - reach));
    const bottom = Math.min(columns - 1, Math.floor(y + reach));
    const rows = [];
    for (let row = top; row <= bottom; row++) {
      let start = -1;
      for (let col = left; col <= right + 1; col++) {
        const inside = col <= right &&
          Math.hypot(col + 0.5 - x, row + 0.5 - y) <= radius + edgeNoise[row][col];
        if (inside && start < 0) start = col;
        if (!inside && start >= 0) {
          rows.push(`M${start * tile} ${row * tile}h${(col - start) * tile}v${tile}h${(start - col) * tile}Z`);
          start = -1;
        }
      }
    }
    opening.setAttribute('d', rows.join(''));
  };

  const update = now => {
    const elapsed = last ? now - last : 16;
    last = now;
    for (const key of ['x', 'y', 'radius']) {
      const gap = target[key] - current[key];
      const easing = key === 'radius' ? 80 : 50;
      current[key] = Math.abs(gap) > 0.06 ? current[key] + gap * (1 - Math.exp(-elapsed / easing)) : target[key];
    }
    draw();
    if (current.x !== target.x || current.y !== target.y || current.radius !== target.radius) {
      raf = requestAnimationFrame(update);
    } else {
      raf = 0;
      last = 0;
    }
  };

  const render = () => {
    if (motion.matches) {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      Object.assign(current, target);
      draw();
    } else if (!raf) {
      raf = requestAnimationFrame(update);
    }
  };

  const pointAt = event => {
    if (event.pointerType === 'touch') return;
    const box = casing.getBoundingClientRect();
    if (!box.width || !box.height) return;
    target.x = (event.clientX - box.left) / box.width * columns;
    target.y = (event.clientY - box.top) / box.height * columns;
    if (current.radius === 0) {
      current.x = target.x;
      current.y = target.y;
    }
    target.radius = openRadius;
    render();
  };

  const close = event => {
    if (event.pointerType === 'touch') return;
    target.radius = 0;
    render();
  };

  hitArea.addEventListener('pointerenter', pointAt);
  hitArea.addEventListener('pointermove', pointAt);
  hitArea.addEventListener('pointerleave', close);
  hitArea.addEventListener('pointercancel', close);
  window.addEventListener('blur', close);
  motion.addEventListener('change', render);
}
