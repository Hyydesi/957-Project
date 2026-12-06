export function createAtmosphere(screen) {
  const hero = screen.closest('.hx');
  const light = hero?.querySelector('.hx__light');
  if (!light) return null;

  const ascii = window.createSvcAscii?.(hero.querySelector('.hx__ascii'), { cellSize: 17, maxDpr: 1 });
  let lastTick = -1;

  const resize = () => {
    const bounds = hero.getBoundingClientRect();
    const screenBounds = screen.getBoundingClientRect();
    const { width, height } = bounds;
    if (!width || !height) return;
    const sourceX = screenBounds.left + screenBounds.width / 2 - bounds.left;
    const sourceY = screenBounds.top + screenBounds.height / 2 - bounds.top;
    hero.style.setProperty('--hx-light-x', `${100 * sourceX / width}%`);
    hero.style.setProperty('--hx-light-y', `${100 * sourceY / height}%`);
    if (ascii && sourceX > 0 && sourceX < width) {
      const centerTop = [sourceX, 0];
      const centerBottom = [sourceX, height];
      ascii.resize(width, height);
      ascii.grid(sourceX, 0, height, height);
      ascii.walls([
        { ft: [0, 0], nt: centerTop, nb: centerBottom, fb: [0, height], lit: 1, id: 0 },
        { ft: [width, 0], nt: centerTop, nb: centerBottom, fb: [width, height], lit: 1, id: 1 }
      ]);
    }
    lastTick = -1;
  };

  const paint = (time, power, reveal, still) => {
    const intensity = Math.min(1, 0.23 + 0.77 * power).toFixed(2);
    const tint = (0.64 * reveal).toFixed(2);
    if (light.style.opacity !== intensity) light.style.opacity = intensity;
    if (light.style.getPropertyValue('--hx-color-light') !== tint) {
      light.style.setProperty('--hx-color-light', tint);
    }

    const tick = still ? 0 : Math.floor(time * 12);
    if (tick === lastTick) return;
    lastTick = tick;
    ascii?.draw(still ? 0 : time);
  };

  const dispose = () => {
    ascii?.walls([]);
    ascii?.draw(0);
    light.style.removeProperty('opacity');
    light.style.removeProperty('--hx-color-light');
    hero.style.removeProperty('--hx-light-x');
    hero.style.removeProperty('--hx-light-y');
  };

  return { resize, paint, dispose };
}
