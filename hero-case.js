const casing = document.querySelector('.hx__case');
const device = casing?.closest('.hx__device');
const screen = device?.querySelector('.hx__screen');
const opening = casing?.querySelector('.hx__case-opening');

if (device && screen && opening) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const size = casing.viewBox.baseVal.width;
  const columns = 80;
  const tile = size / columns;
  const exposed = new Uint8Array(columns * columns);
  let exposedCount = 0;
  let origin;
  let inside = false;
  let raf = 0;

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
    if (exposedCount === 0) {
      opening.removeAttribute('d');
      return;
    }
    if (exposedCount === exposed.length) {
      opening.setAttribute('d', `M0 0H${size}V${size}H0Z`);
      return;
    }
    const rows = [];
    for (let row = 0; row < columns; row++) {
      let start = -1;
      for (let col = 0; col <= columns; col++) {
        const uncovered = col < columns && exposed[row * columns + col];
        if (uncovered && start < 0) start = col;
        if (!uncovered && start >= 0) {
          rows.push(`M${start * tile} ${row * tile}h${(col - start) * tile}v${tile}h${(start - col) * tile}Z`);
          start = -1;
        }
      }
    }
    opening.setAttribute('d', rows.join(''));
  };

  const play = reveal => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (motion.matches) {
      exposed.fill(reveal);
      exposedCount = reveal ? exposed.length : 0;
      draw();
      return;
    }
    if (!origin) return;

    // Keep each tile's state so leaving or entering mid-wave can reverse smoothly.
    const wave = [];
    const direction = reveal ? 1 : -1;
    for (let row = 0; row < columns; row++) {
      for (let col = 0; col < columns; col++) {
        const index = row * columns + col;
        if (exposed[index] === reveal) continue;
        const distance = Math.hypot(col + 0.5 - origin.x, row + 0.5 - origin.y);
        wave.push({ index, order: (distance - edgeNoise[row][col]) * direction });
      }
    }
    if (!wave.length) return;
    wave.sort((a, b) => a.order - b.order);

    const millisecondsPerTile = reveal ? 11 : 8;
    let start;
    let next = 0;
    const advance = now => {
      start ??= now;
      const front = wave[0].order + (now - start) / millisecondsPerTile;
      const previous = next;
      while (next < wave.length && wave[next].order <= front) {
        exposed[wave[next].index] = reveal;
        exposedCount += direction;
        next++;
      }
      if (next !== previous) draw();
      raf = next < wave.length ? requestAnimationFrame(advance) : 0;
    };
    raf = requestAnimationFrame(advance);
  };

  const enter = event => {
    if (event.pointerType === 'touch' || inside) return;
    const box = casing.getBoundingClientRect();
    if (!box.width || !box.height) return;
    let x = event.clientX;
    let y = event.clientY;
    if (screen.contains(document.elementFromPoint(x, y))) {
      const glass = screen.getBoundingClientRect();
      const edges = [
        { x: glass.left, y, distance: x - glass.left },
        { x: glass.right, y, distance: glass.right - x },
        { x, y: glass.top, distance: y - glass.top },
        { x, y: glass.bottom, distance: glass.bottom - y }
      ];
      ({ x, y } = edges.reduce((nearest, edge) => edge.distance < nearest.distance ? edge : nearest));
    }
    origin = { x: (x - box.left) / box.width * columns, y: (y - box.top) / box.height * columns };
    inside = true;
    play(1);
  };

  const leave = event => {
    if (event.pointerType === 'touch' || !inside) return;
    inside = false;
    play(0);
  };

  device.addEventListener('pointerenter', enter);
  device.addEventListener('pointerleave', leave);
  device.addEventListener('pointercancel', leave);
  window.addEventListener('blur', leave);
  motion.addEventListener('change', () => {
    if (motion.matches) play(inside ? 1 : 0);
  });
}
