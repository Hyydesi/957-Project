// ---------- Tracking FX: the Core's ASCII Lạc bird ----------
// 05/12/2026: the butterfly became the Đông Sơn Lạc bird, and it no longer
// flies about: it stands still in the middle of the screen (desktop) with its
// wingspan a third of the screen wide, beating its wings at the clip's own
// pace. The camera no longer follows it and script.js no longer drives
// --cf-rise / --cf-lag / --cf-tilt / --cf-enter; the notes below about those
// describe the butterfly version.
// The clip in the Core's centre slot is redrawn as ASCII — one character per
// cell, tinted with the colour under it — keyed off its own flat background,
// with three red-tagged inspect boxes that hop between bright spots on the
// wings. Ported from the "The Core Bird Lab" artifact (settings saved
// 22/10/2026); the numbers below are that lab's JSON, so retune there and copy
// the new values back rather than editing them by feel.
//
// How it sits in the page:
// · the <video> (.cf__panel-video) stays the source — script.js still sets its
//   playback rate from the scroll speed and its --cf-rise / --cf-lag / --cf-tilt
//   from the scroll; it is just made invisible (styles.css), and this reads
//   those three values back to place the drawing. Under reduced motion
//   script.js swaps the video for a still canvas of the same class; that is
//   sampled the same way.
// · the drawing is a square "clip" (as wide as the slot allows, at most 56vh)
//   that follows the butterfly round the frame, rendered off-screen and then
//   laid into the slot raised, kicked and banked like the old clip was. The
//   inspect boxes, their tags and leader lines are drawn after that, upright.
// · only runs while the slot is on screen.

const CORE_ASCII = {
  // characters
  cell: 5,                 // grid pitch in CSS px
  ramp: ' .:-=+*#%@',      // dark → bright; the first is an empty cell
  threshold: 0.09,         // brightness a keyed cell needs before it gets a character
  flicker: 12.5,           // times a second each cell scrambles to a random character
  scrambleMix: 0.06,       // share of cells that scramble on each beat (was 1: every cell,
                           // which hid the shading; 05/12/2026 the character carries the
                           // brightness, as in the "glyph field" manta, and only a few sparkle)
  // edges and shadow (05/12/2026): a cell on a sharp change of brightness takes
  // a stroke along that edge (- \\ | /), so the feather blades are outlined; a
  // keyed cell too dark for a character gets a sparse dot, so the body keeps
  // its depth instead of being cut off
  edgeMin: 1.1,            // Sobel strength (of key × brightness) that counts as an edge
  dotDensity: 0.55,        // share of dark keyed cells that get a dot
  dotAlpha: 0.55,          // their opacity
  liftBase: 0.7,           // how far a cell's colour is lifted so thin glyphs still read
  clipOpacity: 0,          // the keyed clip left showing under the characters (05/12/2026: off;
                           // added as light it read as a blurred glow under the bird)
  // inspect boxes (the Signal Cards "saved" hybrid follow, a bright wing spot as the cursor)
  boxes: 0,                // 05/12/2026: off, the telemetry callout below replaces them
  spawnDist: 370,          // px the followed spot has to travel to drop the head box
  retargetMin: 0.3, retargetMax: 0.5,  // s between hops to a new bright spot (each hop drops a box)
  boxMinW: 50, boxMaxW: 120, boxMinH: 50, boxMaxH: 120,
  snap: 20,                // box position/size grid, px
  stiff: 5, damp: 0.6,     // spring the boxes slide on
  borderW: 0.5, lineW: 1, appearDur: 0.4, labelSize: 8,
  ink: '#ffffff', inkText: '#111111',  // white frames and tags (05/12/2026; was red #d80000)
  // telemetry callout (05/12/2026): one label at a time, pinned to a part of
  // the bird (wing tip, head, tail) by a bent leader, with live readings off
  // the clip; it hops part to part. A caption sits under the bird.
  calloutHold: 3.2,        // s on each part
  calloutFade: 0.3,        // s to fade out and in on a hop
  calloutSize: 9,          // px, the label's type
  // the label trails the part on a soft spring while the leader is redrawn
  // between them each frame, so the line carries the motion, not the text
  calloutAnchorLag: 0.08,  // s, smooths the anchor's 6px cell snapping
  calloutRestLag: 0.9,     // s, the slow average of the part the label rests off
  calloutSpring: 1.6,      // s, the label spring's period (bigger = lazier)
  calloutDamp: 0.9,        // damping ratio (1 = no overshoot)
  calloutRate: 8,          // readings per second
  calloutReach: 46,        // px out to the side the label rests from its part
  calloutRise: 22,         // px up (wing, head) or down (tail) it rests
  calloutShelf: 18,        // px of level line that rides with the label
  realSpan: 1.6,           // m, the full wingspan the readout scales to
  caption: ['LẠC BIRD · ĐÔNG SƠN · c. 500 BCE', 'GLYPH FIELD'],
  // downwash (05/12/2026): while the wings beat down they shed characters from
  // the upper wing; each drifts down and back (the bird faces right), slows,
  // and burns down * → + → : → . on the character grid until it is gone
  dustRate: 280,           // characters a second at a full downstroke
  dustMax: 420,            // most alive at once
  dustLife: 1.6, dustLifeVar: 1.6,  // s each lives, plus up to this much more (falls ~250–330px)
  dustDown: 90, dustBack: 45,       // px/s it leaves with, down and backwards
  dustSpread: 25,          // px/s of random scatter
  dustDrag: 0.6,           // /s it slows by
  dustSink: 70,            // px/s² it keeps sinking by
  dustAlpha: 0.9,
  dustColor: '255,212,150',// a light gold, added as light, so it reads apart from the drum's copper
  // camera and key
  camSmooth: 2.5,          // /s the crop drifts toward the butterfly
  keyThreshold: 0.06, keySoft: 0.06,   // distance from the corner colour that counts as subject
  clipSize: 0.56,          // (butterfly version) clip side as a share of the viewport height
  // the still Lạc bird: how wide its widest frame is, and how tall its tallest,
  // as a share of the clip (measured off assets/core/lac-bird.mp4)
  birdSpan: 0.84, birdTall: 0.64,
  spanDesktop: 1 / 3,      // wingspan as a share of the screen width, desktop
  spanPhone: 0.7,          // the same on phones, where the words stack under it
  maxTall: 0.7,            // the bird never taller than this share of the screen height
  birdScale: 1.1,          // on top of the above (05/12/2026: +10%)
  colGap: 24,              // px kept clear of the word columns either side (desktop)
  // life while it stands still: the body lifts as the wings beat down and
  // settles as they come up (read off the wing tips in the clip), plus a slow
  // drift and sway round its seat. Shares are of the clip side.
  bob: 0.012,              // most the body lifts or settles, share of the clip (the clip bobs too)
  bobRef: 0.4,             // wing-tip speed (frame heights /s) that counts as a full stroke
  bobStiff: 6, bobDamp: 0.55,  // spring the body rides on (a little give, so it floats)
  drift: 0.012,            // slow wander round its seat, share of the clip
  sway: 1.2,               // degrees of slow sway
  pitch: 2.5,              // degrees the body pitches with the bob's speed
  keepMargin: 0.1,         // room kept between the butterfly and the clip's edge
  edgeFade: 0.01,          // characters fade out over this share of the clip at its edges
  // halo round the butterfly
  haloSize: 1.6, strayDensity: 0.25, strayAlpha: 0.5,
  trail: 0.15,             // s a cell the butterfly just left takes to fade out
  // backdrop (05/12/2026): the face of the Ngọc Lũ Đông Sơn drum (its 14-point
  // sun star, rings of motifs and flight of Lạc birds) round the bird's seat.
  // Its six bands turn on their own, neighbours in opposite directions: always
  // slowly, faster while the page scrolls, the push rippling outward band by
  // band. (The bronze glow that was here is gone.)
  drumColor: '214,128,62', // r,g,b of the drum's characters (the bird's copper)
  drumSrc: 'assets/core/dong-son-drum.webp',
  // 'ascii': the face as characters; 'image': the artwork itself, tinted;
  // 'split' (05/12/2026): the artwork on the left half, characters on the
  // right, cut by a line that stays put on screen while the bands turn through
  // it, so the motifs are digitised as they cross (the bird flies toward them)
  drumMode: 'split',
  drumImageAlpha: 0.1,     // the artwork's opacity (solid, so it reads heavier than the characters)
  drumSeamSoft: 40,        // px over which one half hands over to the other
  drumSeam: false,         // the gold flicker on the cut (05/12/2026: off, the soft handover alone)
  drumSeamCells: 3,        // columns of flickering characters on the cut
  drumSeamColor: '255,212,150', // light gold, as the downwash
  drumSeamAlpha: 0.9,     // added as light, so it glows over the copper
  drumSeamFloor: 0.45,     // least of the face's radial fade it keeps (so it still reads near the bird)
  drumSeamRate: 18,        // character changes per second on the cut
  drumAlpha: 0.32,         // its opacity (before the fade toward the centre and rim)
  drumCell: 6,             // the drum's character pitch, CSS px
  drumTilt: 1.5,           // degrees a band may turn before its characters are re-stamped upright
  drumMin: 0.18,           // coverage a cell needs before it gets a character
  drumDesk: 0.66,          // drum radius, share of the section height (desktop)
  drumPhone: 0.85,         // drum radius, share of the clip side (phones)
  // where the bands split, as shares of the radius, each in an empty gap of
  // the face (measured off the mask): sun star · inner patterns · people and
  // houses · deer and birds · flying Lạc birds · outer patterns and sawtooth
  drumRings: [0, 0.285, 0.413, 0.558, 0.718, 0.826],
  drumBaseTurn: 300,       // s for one turn at rest (the innermost band turns clockwise)
  drumScrollTurn: 2400,    // px of scroll that add one more turn
  drumScrollMax: 6000,     // px/s of scroll counted at most (a jump to an anchor is not a fling)
  drumStagger: 7,          // /s each band catches up with the push of the band inside it
};

class TrackingFX {
  constructor(panel, canvas, opts = {}) {
    this.panel = panel;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.o = { ...CORE_ASCII, ...opts };
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // off-screen: the clip square, a 96px analysis frame, one pixel per cell, the keyed under-layer
    this.clip = document.createElement('canvas');
    this.cctx = this.clip.getContext('2d');
    this.ana = document.createElement('canvas');
    this.ana.width = this.ana.height = 96;
    this.actx = this.ana.getContext('2d', { willReadFrequently: true });
    this.smp = document.createElement('canvas');
    this.sctx = this.smp.getContext('2d', { willReadFrequently: true });
    this.under = document.createElement('canvas');
    this.uctx = this.under.getContext('2d');

    this.bg = null; this.cam = null; this.zoom = 1;
    this.cells = null; this.trailA = null;
    this.centroid = null; this.birdR = { x: 1, y: 1 };
    this.boxes = []; this.focus = null; this.t = 0;
    this.found = null; this.prevTop = null; this.topV = 0; this.lift = 0; this.liftV = 0;
    this.drumR = 0; this.rings = []; this.ringSpin = null; this.lastScroll = null;
    this.field = null; this.anchors = null;
    this.downAt = null; this.period = 1.2; this.goingDown = false;
    this.dust = []; this.dustDebt = 0; this.wingCells = [];
    this.visible = false; this.running = false; this.last = 0;

    this.frame = this.frame.bind(this);
    window.addEventListener('resize', () => this.resize());
    this.resize();
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.sync(); })
      .observe(canvas);
  }

  // the video, or the still canvas script.js puts in its place under reduced motion
  source() { return this.panel.querySelector('.cf__panel-video'); }

  sync() {
    if (this.visible && !this.running) {
      this.running = true;
      this.last = performance.now();
      requestAnimationFrame(this.frame);
    } else if (!this.visible) {
      this.running = false;
    }
  }

  resize() {
    // the canvas covers the section; the clip is sized from the slot's layout
    // width (not its rect: the slot drifts on a transform)
    const box = this.canvas.parentElement;
    const r = { width: box.offsetWidth, height: box.offsetHeight };
    const slotW = this.panel.offsetWidth;
    if (!r.width || !r.height || !slotW) return;
    const o = this.o;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    // the bird's wingspan a third of the screen (most of it on phones), never
    // into the word columns, never taller than maxTall of the screen
    const phone = window.innerWidth < 720;
    let span = window.innerWidth * (phone ? o.spanPhone : o.spanDesktop);
    if (!phone) span = Math.min(span, this.columnGap() - o.colGap * 2);
    span = Math.min(span, window.innerHeight * o.maxTall * o.birdSpan / o.birdTall);
    span *= o.birdScale;
    this.clipPx = Math.max(40, Math.round(span / o.birdSpan));
    this.cols = this.rows = Math.max(4, Math.ceil(this.clipPx / o.cell));
    this.clip.width = this.clip.height = Math.round(this.clipPx * this.dpr);
    this.smp.width = this.under.width = this.cols;
    this.smp.height = this.under.height = this.rows;
    this.cells = null;
    this.trailA = new Float32Array(this.cols * this.rows);
    this.boxes = []; this.focus = null;
    this.paintDrum(phone ? this.clipPx * o.drumPhone : r.height * o.drumDesk);
  }

  // the drum face, in the bird's own ASCII so the two read as one picture.
  // assets/core/dong-son-drum.webp is a white-on-clear mask of the Ngọc Lũ
  // drum's face (rasterised from Trống_đồng_Đông_Sơn.svg at 1600px). Per size
  // it is boiled down to one coverage value per character cell. Each band has
  // its own layer: every so often its cells are read back at the band's
  // current angle and stamped as characters, upright, in the bird's copper:
  // dense motifs get the heavy characters, edges the light ones. Faint at the
  // centre where the bird stands, fullest across the bands, faint at the rim.
  paintDrum(R) {
    const o = this.o, d = this.dpr, dc = o.drumCell;
    this.drumR = Math.max(40, Math.round(R));
    R = this.drumR;
    this.drumReady = false;
    if (!this.drumImg) {
      this.drumImg = new Image();
      this.drumImg.onload = () => this.paintDrum(this.drumR);
      this.drumImg.src = o.drumSrc;
    }
    if (!this.drumImg.complete || !this.drumImg.naturalWidth) return;
    // coverage per cell, a little over the drum's width so turned corners still sample
    const M = Math.ceil(R * 2 / dc);
    const mc = document.createElement('canvas');
    mc.width = mc.height = M;
    const mg = mc.getContext('2d', { willReadFrequently: true });
    mg.imageSmoothingQuality = 'high';
    mg.drawImage(this.drumImg, 0, 0, M, M);
    const px = mg.getImageData(0, 0, M, M).data;
    this.drumM = M;
    this.drumMask = new Float32Array(M * M);
    for (let i = 0; i < M * M; i++) this.drumMask[i] = px[i * 4 + 3] / 255;
    // one stamp per ramp character, already tinted
    const sz = Math.ceil(dc * d);
    this.drumGlyphs = Array.from(o.ramp, (ch, i) => {
      if (!i) return null;
      const g = document.createElement('canvas');
      g.width = g.height = sz;
      const x = g.getContext('2d');
      x.setTransform(d, 0, 0, d, 0, 0);
      x.font = `500 ${Math.max(3, dc * 1.1)}px "Roboto Mono", monospace`;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = `rgb(${o.drumColor})`;
      x.fillText(ch, dc / 2, dc / 2);
      return g;
    });
    // one layer per band, as big as the band's outer edge
    const edges = [...o.drumRings, 1];
    this.rings = o.drumRings.map((r0, k) => {
      const r1 = edges[k + 1], H = Math.ceil(r1 * R + dc);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = Math.round(H * 2 * d);
      return { r0, r1, H, canvas, stamped: null };
    });
    if (!this.ringSpin || this.ringSpin.length !== this.rings.length) {
      this.ringSpin = this.rings.map((_, k) => ({ ang: 0, push: 0, dir: k % 2 ? -1 : 1 }));
    }
    // the cut's characters, in their own (gold) tint
    this.seamGlyphs = Array.from(o.ramp, (ch, i) => {
      if (!i) return null;
      const g = document.createElement('canvas');
      g.width = g.height = sz;
      const x = g.getContext('2d');
      x.setTransform(d, 0, 0, d, 0, 0);
      x.font = `500 ${Math.max(3, dc * 1.1)}px "Roboto Mono", monospace`;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = `rgb(${o.drumSeamColor})`;
      x.fillText(ch, dc / 2, dc / 2);
      return g;
    });
    this.drumFace = o.drumMode === 'ascii' ? null : this.paintFace();
    this.drumReady = true;
  }

  // fade of the face with radius (share of R): dim centre, full mid, soft rim
  drumFade(q) {
    return q < 0.22 ? 0.12 : q < 0.55 ? 0.12 + (q - 0.22) / 0.33 * 0.88 : q < 0.85 ? 1 : Math.max(0, 1 - (q - 0.85) / 0.15 * 0.7);
  }

  // the artwork's coverage at (x, y) from the centre, with the face turned by ang
  drumCov(x, y, ang) {
    const dc = this.o.drumCell, R = this.drumR, M = this.drumM, mask = this.drumMask;
    const c = Math.cos(-ang), sn = Math.sin(-ang);
    const u = (x * c - y * sn + R) / dc - 0.5, v = (x * sn + y * c + R) / dc - 0.5;
    const u0 = Math.floor(u), v0 = Math.floor(v);
    if (u0 < 0 || v0 < 0 || u0 >= M - 1 || v0 >= M - 1) return 0;
    const fu = u - u0, fv = v - v0, m = v0 * M + u0;
    return (mask[m] * (1 - fu) + mask[m + 1] * fu) * (1 - fv) + (mask[m + M] * (1 - fu) + mask[m + M + 1] * fu) * fv;
  }

  // the plain face: the artwork tinted copper, faded like the characters.
  // Bands are cut from it with a clip each frame, so it is painted once.
  paintFace() {
    const o = this.o, d = this.dpr, R = this.drumR;
    const face = document.createElement('canvas');
    face.width = face.height = Math.round(R * 2 * d);
    const g = face.getContext('2d');
    g.setTransform(d, 0, 0, d, R * d, R * d);
    g.imageSmoothingQuality = 'high';
    g.drawImage(this.drumImg, -R, -R, R * 2, R * 2);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = `rgb(${o.drumColor})`;
    g.fillRect(-R, -R, R * 2, R * 2);
    g.globalCompositeOperation = 'destination-in';
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, R);
    [[0, 0.12], [0.22, 0.12], [0.55, 1], [0.85, 1], [1, 0.3]].forEach(([q, a]) => grad.addColorStop(q, `rgba(0,0,0,${a})`));
    g.fillStyle = grad;
    g.fillRect(-R, -R, R * 2, R * 2);
    return face;
  }

  // band k's characters at angle `ang`, into its layer
  stampRing(k, ang) {
    const o = this.o, d = this.dpr, dc = o.drumCell, R = this.drumR, M = this.drumM, mask = this.drumMask;
    const ring = this.rings[k], g = ring.canvas.getContext('2d'), ramp = o.ramp, H = ring.H;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, ring.canvas.width, ring.canvas.height);
    const c = Math.cos(-ang), sn = Math.sin(-ang), sz = dc * d;
    const rIn = ring.r0 * R, rOut = ring.r1 * R;
    // the cells of the whole face's grid that fall in this band's square
    const lo = Math.max(0, Math.floor((R - rOut) / dc)), hi = Math.min(Math.ceil(R * 2 / dc), Math.ceil((R + rOut) / dc));
    // cells that land off the canvas are left out (the face is now bigger than
    // the section is tall); the band is re-stamped if the seat moves
    const seat = this.drumSeat || { x: this.w / 2, y: this.h / 2 }, pad = dc * 3;
    let culled = false;
    const xMin = -seat.x - pad, xMax = this.w - seat.x + pad, yMin = -seat.y - pad, yMax = this.h - seat.y + pad;
    const fade = (q) => this.drumFade(q);
    // split: only the right half, handing over across the seam
    const split = o.drumMode === 'split', soft = o.drumSeamSoft, sx0 = split ? -soft / 2 - dc : -Infinity;
    for (let j = lo; j < hi; j++) {
      const y = (j + 0.5) * dc - R;
      if (y < yMin || y > yMax) { if (Math.abs(y) < rOut) culled = true; continue; }
      for (let i = lo; i < hi; i++) {
        const x = (i + 0.5) * dc - R;
        if (x < sx0) continue;
        if (x < xMin || x > xMax) { if (Math.hypot(x, y) < rOut) culled = true; continue; }
        const r = Math.hypot(x, y);
        if (r < rIn || r >= rOut) continue;
        // where this cell sits on the unturned face (bilinear)
        const u = (x * c - y * sn + R) / dc - 0.5, v = (x * sn + y * c + R) / dc - 0.5;
        const u0 = Math.floor(u), v0 = Math.floor(v);
        if (u0 < 0 || v0 < 0 || u0 >= M - 1 || v0 >= M - 1) continue;
        const fu = u - u0, fv = v - v0, m = v0 * M + u0;
        const cov = (mask[m] * (1 - fu) + mask[m + 1] * fu) * (1 - fv) + (mask[m + M] * (1 - fu) + mask[m + M + 1] * fu) * fv;
        if (cov < o.drumMin) continue;
        let a = fade(r / R) * Math.min(1, cov * 1.6);
        if (split && x < soft / 2) { const t = (x + soft / 2) / soft; a *= t <= 0 ? 0 : t * t * (3 - 2 * t); }
        if (a < 0.04) continue;
        const idx = Math.min(ramp.length - 1, 1 + Math.floor(cov * (ramp.length - 1)));
        g.globalAlpha = a;
        g.drawImage(this.drumGlyphs[idx], (x - dc / 2 + H) * d, (y - dc / 2 + H) * d, sz, sz);
      }
    }
    g.globalAlpha = 1;
    ring.stamped = ang; ring.seat = { x: seat.x, y: seat.y }; ring.culled = culled;
  }

  // behind the bird: the drum's bands turning on the seat (still under reduced
  // motion). Each band turns its own way at a slow base rate; the scroll's
  // speed is added as a push the innermost band takes up first and each band
  // further out takes from the one inside it, a beat later.
  drawBackdrop(ctx, seatX, seatY, dt) {
    const o = this.o;
    if (!this.drumReady) return;
    const sy = window.scrollY;
    if (!this.still && dt > 0) {
      const v = this.lastScroll == null ? 0 : Math.max(-o.drumScrollMax, Math.min(o.drumScrollMax, (sy - this.lastScroll) / dt));
      const base = Math.PI * 2 / o.drumBaseTurn, k = 1 - Math.exp(-dt * o.drumStagger);
      let push = v / o.drumScrollTurn * Math.PI * 2;
      for (const sp of this.ringSpin) {
        sp.push += (push - sp.push) * k;
        push = sp.push;
        sp.ang += sp.dir * (base + sp.push) * dt;
      }
    }
    this.lastScroll = sy;
    this.drumSeat = { x: seatX, y: seatY };
    // re-stamp one band a frame: the first unstamped, else the one whose
    // characters have tilted furthest past drumTilt (a degree or two of tilt
    // on a 6px character doesn't show; re-stamping the big outer band does),
    // or whose seat has moved enough to uncover cells it left out
    const tilt = o.drumTilt * Math.PI / 180;
    let pick = -1, worst = 1;
    const ascii = o.drumMode !== 'image', image = o.drumMode !== 'ascii' && this.drumFace;
    if (ascii) this.rings.forEach((ring, k) => {
      if (ring.stamped == null) { this.stampRing(k, this.ringSpin[k].ang); return; }
      const moved = !ring.culled ? 0 : Math.hypot(seatX - ring.seat.x, seatY - ring.seat.y) / (o.drumCell * 2);
      const off = Math.max(Math.abs(this.ringSpin[k].ang - ring.stamped) / tilt, moved);
      if (off > worst) { worst = off; pick = k; }
    });
    if (pick >= 0) this.stampRing(pick, this.ringSpin[pick].ang);
    if (image) this.drawFace(ctx, seatX, seatY);
    if (ascii) {
      ctx.save();
      ctx.globalAlpha = o.drumAlpha;
      ctx.translate(seatX, seatY);
      this.rings.forEach((ring, k) => {
        ctx.save();
        ctx.rotate(this.ringSpin[k].ang - ring.stamped);
        ctx.drawImage(ring.canvas, -ring.H, -ring.H, ring.H * 2, ring.H * 2);
        ctx.restore();
      });
      ctx.restore();
    }
    if (o.drumMode === 'split' && o.drumSeam) this.drawSeam(ctx, seatX, seatY);
  }

  // the artwork's bands, each cut from the face and turned to its own angle;
  // in split mode only the left half, fading out across the seam
  drawFace(ctx, seatX, seatY) {
    const o = this.o, d = this.dpr, R = this.drumR, TAU = Math.PI * 2;
    const split = o.drumMode === 'split', soft = o.drumSeamSoft;
    let L = this.faceLayer;
    if (!L) L = this.faceLayer = document.createElement('canvas');
    if (L.width !== this.canvas.width || L.height !== this.canvas.height) { L.width = this.canvas.width; L.height = this.canvas.height; }
    const g = L.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, L.width, L.height);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.save();
    if (split) { g.beginPath(); g.rect(0, 0, seatX + soft / 2, this.h); g.clip(); }
    g.translate(seatX, seatY);
    this.rings.forEach((ring, k) => {
      g.save();
      g.beginPath();
      g.arc(0, 0, ring.r1 * R, 0, TAU);
      if (ring.r0 > 0) { g.moveTo(ring.r0 * R, 0); g.arc(0, 0, ring.r0 * R, 0, TAU, true); }
      g.clip();
      g.rotate(this.ringSpin[k].ang);
      g.drawImage(this.drumFace, -R, -R, R * 2, R * 2);
      g.restore();
    });
    g.restore();
    if (split) {
      g.globalCompositeOperation = 'destination-in';
      const gr = g.createLinearGradient(seatX - soft / 2, 0, seatX + soft / 2, 0);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, this.w, this.h);
      g.globalCompositeOperation = 'source-over';
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = o.drumImageAlpha;
    ctx.drawImage(L, 0, 0);
    ctx.restore();
  }

  // the cut: a few columns of gold characters flickering wherever the face has
  // artwork under them, like a scan head digitising it as it turns past
  drawSeam(ctx, seatX, seatY) {
    const o = this.o, dc = o.drumCell, R = this.drumR, n = o.drumSeamCells, ramp = o.ramp;
    const tick = this.still ? 0 : Math.floor(this.t * o.drumSeamRate);
    const j0 = Math.max(0, Math.floor((R - seatY) / dc)), j1 = Math.min(Math.ceil(R * 2 / dc), Math.ceil((R + this.h - seatY) / dc));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(seatX, seatY);
    for (let c = 0; c < n; c++) {
      const off = c - (n - 1) / 2, x = off * dc, w = 1 - Math.abs(off) / (n / 2 + 0.5);
      for (let j = j0; j < j1; j++) {
        const y = (j + 0.5) * dc - R, r = Math.hypot(x, y);
        if (r >= R) continue;
        const q = r / R;
        let k = 0;
        while (k < this.rings.length - 1 && q >= this.rings[k].r1) k++;
        const cov = this.drumCov(x, y, this.ringSpin[k].ang);
        if (cov < o.drumMin) continue;
        const a = o.drumSeamAlpha * w * Math.max(o.drumSeamFloor, this.drumFade(q)) * Math.min(1, cov * 1.6);
        if (a < 0.03) continue;
        // a cheap hash of cell and tick picks the character
        const h = Math.imul(j * 73856093 ^ c * 19349663 ^ tick * 83492791, 2654435761) >>> 0;
        const idx = 1 + (h % (ramp.length - 1));
        ctx.globalAlpha = a;
        ctx.drawImage(this.seamGlyphs[idx], x - dc / 2, y - dc / 2, dc, dc);
      }
    }
    ctx.restore();
  }

  // the room between the two word columns, from their layout (the words' wave
  // transform is left out, it only nudges them)
  columnGap() {
    const edge = (side, pick) => {
      const col = this.canvas.parentElement.querySelector(`.cf__col--${side}`);
      if (!col) return null;
      const r = col.getBoundingClientRect();
      const xs = Array.from(col.querySelectorAll('.cf__word')).map((w) => {
        const left = r.left + w.offsetLeft;
        return side === 'left' ? left + w.offsetWidth : left;
      });
      return xs.length ? pick(...xs) : null;
    };
    const l = edge('left', Math.max), rt = edge('right', Math.min);
    return l == null || rt == null ? window.innerWidth : rt - l;
  }

  // 1 where the subject is, 0 on the background (the mean of the first frame's corners)
  key(r, g, b, a) {
    if (a < 128 || !this.bg) return 0;
    const d = Math.hypot(r - this.bg[0], g - this.bg[1], b - this.bg[2]) / 441;
    return Math.min(1, Math.max(0, (d - this.o.keyThreshold) / Math.max(0.001, this.o.keySoft)));
  }

  // centroid and bounds of the subject, in source px, from a 96 × 96 read
  analyse(src, vw, vh) {
    const A = this.actx;
    A.clearRect(0, 0, 96, 96);
    A.drawImage(src, 0, 0, 96, 96);
    const px = A.getImageData(0, 0, 96, 96).data;
    if (!this.bg) {
      const corners = [0, 95, 95 * 96, 96 * 96 - 1].map((i) => i * 4);
      this.bg = [0, 1, 2].map((c) => corners.reduce((s, i) => s + px[i + c], 0) / 4);
    }
    let sx = 0, sy = 0, sw = 0, minX = 96, minY = 96, maxX = 0, maxY = 0;
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      const i = (y * 96 + x) * 4;
      const a = this.key(px[i], px[i + 1], px[i + 2], px[i + 3]);
      if (a < 0.5) continue;
      sx += x * a; sy += y * a; sw += a;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    if (sw < 2) return null;
    const kx = vw / 96, ky = vh / 96;
    return {
      x: (sx / sw + 0.5) * kx, y: (sy / sw + 0.5) * ky,
      rx: (maxX - minX + 1) / 2 * kx, ry: (maxY - minY + 1) / 2 * ky,
      x0: minX * kx, x1: (maxX + 1) * kx, y0: minY * ky, y1: (maxY + 1) * ky,
    };
  }

  frame(now) {
    if (!this.running) return;
    requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const src = this.source();
    if (!src || !this.cols) return;
    const vw = src.videoWidth || src.width, vh = src.videoHeight || src.height;
    if (!vw || (src.readyState !== undefined && src.readyState < 2)) return;
    this.t += dt;

    // where script.js has put the clip this frame: the slot's centre (it drifts
    // with the field), raised, kicked, and lowered while it flies in
    // standing still: desktop, the middle of the pinned section (= the screen,
    // once it has slid in); phones, the middle of the slot above the words
    const pr = this.panel.getBoundingClientRect(), cr = this.canvas.getBoundingClientRect();
    const desk = window.innerWidth >= 720;
    const m = this.life(dt, vh);
    const seatX = desk ? this.w / 2 : pr.left - cr.left + pr.width / 2;
    const seatY = desk ? this.h / 2 : pr.top - cr.top + pr.height / 2;
    const xf = {
      cx: seatX + m.x,
      cy: seatY + m.y,
      ang: m.ang,
      half: this.clipPx / 2,
    };

    this.drawClip(src, vw, vh, dt);
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    this.drawBackdrop(ctx, seatX, seatY, dt);
    this.stepDust(dt, xf);
    ctx.save();
    ctx.translate(xf.cx, xf.cy);
    ctx.rotate(xf.ang);
    // added as light, so the clip's dark keyed under-layer never blots out the drum
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.clip, -xf.half, -xf.half, this.clipPx, this.clipPx);
    ctx.restore();
    // inspect boxes (off by default): the bright reading inside goes into the (banked) clip, the frames upright on top
    if (this.o.boxes > 0) {
      this.stepBoxes(dt);
      const rects = this.boxRects(xf);
      this.drawLens(rects, xf);
      ctx.save();
      ctx.translate(xf.cx, xf.cy);
      ctx.rotate(xf.ang);
      ctx.drawImage(this.lensLayer, -xf.half, -xf.half, this.clipPx, this.clipPx);
      ctx.restore();
      this.drawFrames(rects);
    }
    this.drawCallout(xf, seatX, seatY, vw, dt);
  }

  // ---------- downwash ----------
  stepDust(dt, xf) {
    const o = this.o, ctx = this.ctx, cell = o.cell, cols = this.cols;
    if (this.still) { this.dust.length = 0; return; }
    // shed in proportion to how hard the wings are beating down
    const stroke = Math.max(0, Math.min(1, this.topV / o.bobRef));
    this.dustDebt += o.dustRate * stroke * dt;
    const wc = this.wingCells;
    while (this.dustDebt >= 1) {
      this.dustDebt -= 1;
      if (!wc.length || this.dust.length >= o.dustMax) continue;
      const i = wc[(Math.random() * wc.length) | 0];
      const p = toSlot(xf, (i % cols) * cell + cell / 2, Math.floor(i / cols) * cell + cell / 2);
      const life = o.dustLife + Math.random() * o.dustLifeVar;
      this.dust.push({
        x: p.x, y: p.y, life, left: life,
        vx: -o.dustBack * (0.5 + Math.random()) + (Math.random() - 0.5) * o.dustSpread,
        vy: o.dustDown * (0.5 + Math.random()) + (Math.random() - 0.5) * o.dustSpread,
      });
    }
    this.dustDebt = Math.min(this.dustDebt, 1);
    // move, and draw on the character grid
    const burn = '.:+*', k = Math.exp(-o.dustDrag * dt);
    ctx.font = `500 ${Math.max(3, cell * 1.1)}px "Roboto Mono", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgb(${o.dustColor})`;
    ctx.globalCompositeOperation = 'lighter';
    let n = 0;
    for (const d of this.dust) {
      d.left -= dt;
      if (d.left <= 0) continue;
      d.vx *= k; d.vy = d.vy * k + o.dustSink * dt;
      d.x += d.vx * dt; d.y += d.vy * dt;
      this.dust[n++] = d;
      const f = d.left / d.life;
      ctx.globalAlpha = o.dustAlpha * Math.min(1, f * 1.6);
      ctx.fillText(burn[Math.min(burn.length - 1, (f * burn.length) | 0)],
        Math.round(d.x / cell) * cell + cell / 2, Math.round(d.y / cell) * cell + cell / 2);
    }
    this.dust.length = n;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- telemetry callout ----------
  // The wing beat is read off the wing tips (the top of the subject): a beat
  // starts when they turn to travel down; the period between starts gives the
  // rate, the time since the last start the phase.
  readings(part, xf, vw) {
    const o = this.o, f = this.found, cp = this.clipPx;
    const fmt = (v, d, w = 0) => v.toFixed(d).padStart(w, ' ');
    const pad3 = (v) => String(Math.round(v)).padStart(3, '0');
    if (part === 'wing') {
      const span = f ? o.realSpan * ((f.x1 - f.x0) / vw) / o.birdSpan : 0;
      const phase = this.downAt == null ? 0 : ((this.t - this.downAt) / this.period * 360) % 360;
      return [`SPAN Ø ${fmt(span, 2, 5)} m`, `FLAP ${fmt(1 / this.period, 2, 5)} Hz  φ ${pad3(phase)}°`];
    }
    if (part === 'head') {
      const hdg = (90 + xf.ang * 180 / Math.PI + 360) % 360;
      return [`HDG ${fmt(hdg, 1, 5)}°`, `x ${fmt(xf.cx / this.w, 2, 5)} · y ${fmt(xf.cy / this.h, 2, 5)}`];
    }
    const a = this.anchors, c = this.centroid;
    const th = a && a.tail && c ? Math.atan2(c.y * o.cell - a.tail.y, c.x * o.cell - a.tail.x) * 180 / Math.PI : 0;
    return [`TAIL θ ${fmt(th, 1, 6)}°`, `ALT ${fmt(120 - (this.lift / cp) * 400, 1, 5)} m`];
  }

  drawCallout(xf, seatX, seatY, vw, dt) {
    const o = this.o, ctx = this.ctx;
    // the beat clock
    if (!this.goingDown && this.topV > 0.05) {
      if (this.downAt != null) {
        const p = this.t - this.downAt;
        if (p > 0.25 && p < 6) this.period += (p - this.period) * 0.35;
      }
      this.downAt = this.t; this.goingDown = true;
    } else if (this.goingDown && this.topV < -0.05) this.goingDown = false;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.font = `500 ${o.calloutSize}px "Roboto Mono", monospace`;
    ctx.textBaseline = 'middle';
    const lh = o.calloutSize + 4;

    // which part, and how far into its hold
    const parts = ['wing', 'head', 'tail'];
    const hold = this.still ? Infinity : o.calloutHold;
    const k = Math.floor(this.t / hold), into = this.t - k * hold;
    const part = parts[k % parts.length];
    const anchor = this.anchors && this.anchors[part];
    const fade = Math.min(1, into / o.calloutFade, (hold - into) / o.calloutFade);
    if (anchor && fade > 0) {
      const raw = toSlot(xf, anchor.x, anchor.y);
      const phone = window.innerWidth < 720;
      const left = Math.max(8, 96 - this.canvas.getBoundingClientRect().left), right = this.w - 8;
      // The label and the part it names move at different speeds: the anchor
      // dot follows the part almost at once (only the 6px cell snapping is
      // smoothed out), the label trails it on a soft spring, and the leader is
      // redrawn between the two every frame, so the line takes up the motion.
      let co = this.co;
      const fresh = !co || co.part !== part;
      if (fresh) {
        co = this.co = { part, ax: raw.x, ay: raw.y, mx: raw.x, my: raw.y, lx: raw.x, ly: raw.y, vx: 0, vy: 0, at: -1, txt: null, sx: 1 };
      }
      const ka = 1 - Math.exp(-dt / o.calloutAnchorLag);
      co.ax += (raw.x - co.ax) * ka; co.ay += (raw.y - co.ay) * ka;
      // the label rests off a slow average of the part, so a full wing beat
      // swings the leader, not the text
      const km = 1 - Math.exp(-dt / o.calloutRestLag);
      co.mx += (raw.x - co.mx) * km; co.my += (raw.y - co.my) * km;
      // readings tick at a steady rate rather than every frame
      if (fresh || this.t - co.at >= 1 / o.calloutRate) { co.txt = this.readings(part, xf, vw); co.at = this.t; }
      const [l1, l2] = co.txt;
      const tw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width);
      // where the label wants to be, relative to the (smoothed) part
      let gx, gy;
      if (!phone) {
        if (fresh) {
          // side chosen once per part, so it never flips mid-hold
          let sx = part === 'tail' ? -1 : 1;
          if (sx > 0 && raw.x + tw + 60 > right) sx = -1;
          else if (sx < 0 && raw.x - tw - 60 < left) sx = 1;
          co.sx = sx;
        }
        const sy = part === 'tail' ? 1 : -1;
        gx = co.mx + co.sx * o.calloutReach; gy = co.my + sy * o.calloutRise;
      } else {
        gx = Math.min(Math.max(co.mx + 8, left), right - tw);
        gy = seatY - this.clipPx * o.birdTall / 2 - 26;
        if (fresh) { co.lx = gx; co.ly = gy; }
      }
      // damped spring (stiffness from the period, a touch under critical)
      const w = 2 * Math.PI / o.calloutSpring, z = o.calloutDamp;
      co.vx += ((gx - co.lx) * w * w - co.vx * 2 * z * w) * dt; co.lx += co.vx * dt;
      co.vy += ((gy - co.ly) * w * w - co.vy * 2 * z * w) * dt; co.ly += co.vy * dt;
      if (!phone) {
        // keep the text on screen however far the spring swings it
        co.lx = co.sx > 0 ? Math.min(co.lx, right - tw - 6) : Math.max(co.lx, left + tw + 6);
      }

      const g = Math.min(1, into / (o.calloutFade * 1.5));
      const ax = co.ax, ay = co.ay;
      ctx.strokeStyle = o.ink; ctx.fillStyle = o.ink; ctx.lineWidth = 0.75;
      ctx.globalAlpha = 0.9 * fade;
      ctx.fillRect(Math.round(ax) - 1.5, Math.round(ay) - 1.5, 3, 3);
      let tx, ty, align;
      if (!phone) {
        // dot → elbow (moves freely) → a short shelf that rides with the label
        const shelf = o.calloutShelf, ex = co.lx - co.sx * shelf, ey = co.ly;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.lineTo(co.lx, ey); ctx.stroke();
        tx = co.lx + co.sx * 6; ty = ey; align = co.sx > 0 ? 'left' : 'right';
      } else {
        // phones: label in a row above the bird; the leader climbs to its rule
        tx = co.lx; ty = co.ly;
        const uy = ty + lh + 4;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay + (uy - ay) * g);
        if (g >= 1) {
          const a0 = Math.min(ax, tx), a1 = Math.max(ax, tx + tw);
          ctx.moveTo(a0, uy); ctx.lineTo(a1, uy);
        }
        ctx.stroke();
        align = 'left';
      }
      ctx.textAlign = align;
      ctx.globalAlpha = 0.95 * fade * g; ctx.fillText(l1, tx, ty - lh / 2);
      ctx.globalAlpha = 0.5 * fade * g; ctx.fillText(l2, tx, ty + lh / 2);
    }

    // the caption under the bird, with a running clock
    const cy = seatY + this.clipPx * o.birdTall / 2 + 22;
    const ms = Math.floor(this.t * 100), clock = `${String(Math.floor(ms / 6000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 100) % 60).padStart(2, '0')}.${String(ms % 100).padStart(2, '0')}`;
    ctx.textAlign = 'center';
    ctx.globalAlpha = 0.6; ctx.fillStyle = o.ink;
    ctx.fillText(o.caption[0], seatX, cy);
    ctx.globalAlpha = 0.35;
    ctx.fillText(`${o.caption[1]}  ${clock}`, seatX, cy + lh);
    ctx.globalAlpha = 1;
  }

  // the bird's own small movement round its seat (none under reduced motion).
  // The wing tips are the top of the subject in the clip: while they travel
  // down the body is pushed up, while they come up it settles; a damped spring
  // turns that into a soft bob in time with each beat.
  life(dt, vh) {
    if (this.still) return { x: 0, y: 0, ang: 0 };
    const o = this.o, cp = this.clipPx, f = this.found;
    if (f && vh) {
      const top = f.y0 / vh;
      if (this.prevTop != null && dt > 0) {
        const v = (top - this.prevTop) / dt;
        this.topV += (v - this.topV) * (1 - Math.exp(-dt * 12));
      }
      this.prevTop = top;
    }
    const stroke = Math.max(-1, Math.min(1, this.topV / o.bobRef));
    const target = -stroke * o.bob * cp;
    const k = o.bobStiff, c = 2 * o.bobDamp * k;
    this.liftV += ((target - this.lift) * k * k - this.liftV * c) * dt;
    this.lift += this.liftV * dt;
    const t = this.t, TAU = Math.PI * 2;
    return {
      x: Math.sin(t * TAU / 7.3) * o.drift * cp,
      y: this.lift + Math.sin(t * TAU / 5.1 + 1) * o.drift * 0.8 * cp,
      ang: (Math.sin(t * TAU / 6.4) * o.sway + (this.liftV / cp) * o.pitch * 10) * Math.PI / 180,
    };
  }

  // the clip square: camera, characters, halo
  drawClip(src, vw, vh, dt) {
    const o = this.o, ctx = this.cctx, cp = this.clipPx, cell = o.cell, cols = this.cols, rows = this.rows;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, cp, cp);

    // camera: drift toward the butterfly, but never let it past the margin; back off the
    // zoom (fast) when the wings spread too wide for it, creep back (slow) when they fold
    // the camera holds still on the whole (square) frame: the bird is placed in
    // the clip by the video itself. analyse() still finds it, for the halo and
    // the inspect boxes.
    const found = this.analyse(src, vw, vh);
    this.found = found;
    const cropW = vw, cropH = vh, sx = 0, sy = 0;
    if (found) {
      this.centroid = { x: (found.x - sx) / cropW * cols, y: (found.y - sy) / cropH * rows };
      this.birdR = { x: Math.max(2, found.rx / cropW * cols), y: Math.max(2, found.ry / cropH * rows) };
    }

    // one pixel per cell
    const sc = this.sctx;
    sc.clearRect(0, 0, cols, rows);
    sc.drawImage(src, sx, sy, cropW, cropH, 0, 0, cols, rows);
    const px = sc.getImageData(0, 0, cols, rows).data;

    const ramp = o.ramp, n = cols * rows;
    if (!this.cells || this.cells.length !== n) this.cells = Array.from({ length: n }, () => ({ a: 0, lum: 0, r: 0, g: 0, b: 0, show: 0, idx: 0, ch: ' ', ef: 1 }));
    const cells = this.cells;
    const decay = o.trail > 0 ? Math.exp(-dt / o.trail) : 0;
    const c0 = this.centroid || { x: cols / 2, y: rows / 2 };
    const hx = this.birdR.x * o.haloSize, hy = this.birdR.y * o.haloSize;
    const flick = this.still ? 0 : o.flicker;
    const t = this.t, fadeCells = o.edgeFade * cols;

    // pass 1: key, brightness and colour per cell; the parts the callout pins to
    if (!this.field || this.field.length !== n) this.field = new Float32Array(n);
    const field = this.field;
    let top = null, head = null, tail = null;
    const wingCells = this.wingCells; wingCells.length = 0;
    const bandLo = c0.y - this.birdR.y * 0.3, bandHi = c0.y + this.birdR.y * 0.3;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col, p = i * 4;
        const r = px[p], g = px[p + 1], b = px[p + 2];
        let a = this.key(r, g, b, px[p + 3]);
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        // a cell the butterfly just left fades out instead of switching off
        if (o.trail > 0) { this.trailA[i] = Math.max(a, this.trailA[i] * decay); a = this.trailA[i]; }
        const ef = fadeCells > 0 ? Math.min(1, Math.min(col, row, cols - 1 - col, rows - 1 - row) / fadeCells) : 1;
        a *= ef;
        const ce = cells[i];
        ce.a = a; ce.lum = lum; ce.r = r; ce.g = g; ce.b = b; ce.ef = ef;
        field[i] = a * lum;
        if (a > 0.5 && lum >= o.threshold) {
          if (row < c0.y - this.birdR.y * 0.1 && col < c0.x + this.birdR.x * 0.3) wingCells.push(i);
          // the wing tip: the highest cell over the body (the head, out front, is left out)
          if (!top && col > c0.x - this.birdR.x * 0.7 && col < c0.x + this.birdR.x * 0.3) top = { col, row };
          if (!head || col > head.col) head = { col, row };
          if (row >= bandLo && row <= bandHi && (!tail || col < tail.col)) tail = { col, row };
        }
      }
    }
    const at = (q) => q && { x: q.col * cell + cell / 2, y: q.row * cell + cell / 2 };
    this.anchors = { wing: at(top), head: at(head), tail: at(tail) };

    // pass 2: the character for each cell
    const F = (c, r) => field[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col, ce = cells[i], a = ce.a, lum = ce.lum;
        let show = 0, nGlyph = 0, ch = null;
        if (a > 0.04 && lum >= o.threshold) {
          show = a; nGlyph = (lum - o.threshold) / (1 - o.threshold);
          // a stroke along a sharp edge: the edge runs square to the gradient
          const gx = F(col + 1, row - 1) + 2 * F(col + 1, row) + F(col + 1, row + 1) - F(col - 1, row - 1) - 2 * F(col - 1, row) - F(col - 1, row + 1);
          const gy = F(col - 1, row + 1) + 2 * F(col, row + 1) + F(col + 1, row + 1) - F(col - 1, row - 1) - 2 * F(col, row - 1) - F(col + 1, row - 1);
          // only inside the bird (the outline keeps its weighted characters), where a blade meets the one behind it
          const inside = row > 0 && col > 0 && row < rows - 1 && col < cols - 1 &&
            cells[i - 1].a > 0.5 && cells[i + 1].a > 0.5 && cells[i - cols].a > 0.5 && cells[i + cols].a > 0.5;
          if (inside && Math.hypot(gx, gy) > o.edgeMin) {
            const deg = ((Math.atan2(gy, gx) * 180 / Math.PI + 90) % 180 + 180) % 180;
            ch = deg < 22.5 || deg >= 157.5 ? '-' : deg < 67.5 ? '\\' : deg < 112.5 ? '|' : '/';
          }
        } else if (a > 0.3 && o.dotDensity > 0 && rnd(i, 41) < o.dotDensity * (0.35 + 0.65 * lum / o.threshold)) {
          // too dark for a character, still part of the bird: a sparse dot
          show = a * o.dotAlpha; ch = '.';
        }
        // stray characters in an ellipse round the butterfly
        const d = Math.hypot((col + 0.5 - c0.x) / hx, (row + 0.5 - c0.y) / hy);
        if (d < 1 && o.strayDensity > 0) {
          const fall = 1 - d;
          const epoch = Math.floor(t * Math.max(flick, 0.5) + rnd(i, 3) * 7);
          if (rnd(i, epoch, 11) < o.strayDensity * fall) {
            const v = o.strayAlpha * fall * 0.7;
            if (v > show) { show = v; nGlyph = 0.1 + rnd(i, epoch, 12) * 0.5; ch = null; }
          }
        }
        show *= ce.ef;
        if (show < 0.03) { ce.show = 0; continue; }
        let idx = Math.min(ramp.length - 1, 1 + Math.floor(Math.min(1, Math.max(0, nGlyph)) * (ramp.length - 1)));
        // scramble: a few cells, each on its own beat, swap in any character
        if (flick > 0) {
          const ep = Math.floor(t * flick + rnd(i, 5) * 7);
          if (rnd(i, ep, 17) < o.scrambleMix) { idx = 1 + Math.floor(rnd(i, ep, 19) * (ramp.length - 1)); ch = null; }
        }
        ce.show = show; ce.idx = idx; ce.ch = ch || ramp[idx];
      }
    }

    // the keyed clip, faintly, under the characters
    if (o.clipOpacity > 0) {
      const img = this.uctx.createImageData(cols, rows);
      for (let i = 0; i < n; i++) { const ce = cells[i]; img.data.set([ce.r, ce.g, ce.b, Math.round(ce.a * 255)], i * 4); }
      this.uctx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = o.clipOpacity;
      ctx.drawImage(this.under, 0, 0, cp, cp);
      ctx.globalAlpha = 1;
    }

    ctx.font = `500 ${Math.max(3, cell * 1.1)}px "Roboto Mono", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const ce = cells[i];
      if (!ce.show) continue;
      ctx.globalAlpha = ce.show;
      ctx.fillStyle = this.color(ce);
      ctx.fillText(ce.ch, (i % cols) * cell + cell / 2, Math.floor(i / cols) * cell + cell / 2);
    }
    ctx.globalAlpha = 1;
  }

  // the colour under a cell, lifted so thin characters still read on the black
  color(ce) {
    const k = 255 / Math.max(ce.r, ce.g, ce.b, 1);
    const lift = this.o.liftBase + ce.lum * (1 - this.o.liftBase);
    const ch = (v) => Math.min(255, v * k * lift + ce.lum * 60) | 0;
    return `rgb(${ch(ce.r)},${ch(ce.g)},${ch(ce.b)})`;
  }

  // ---------- inspect boxes ----------
  // The head box springs after a bright spot on the wings; every hop to a new
  // spot (or a long enough travel) drops it where it is and slides a new head
  // out of it; the oldest box goes. Clip-space px.
  boxSize(n) {
    const o = this.o, q = o.snap;
    const w = o.boxMinW + (o.boxMaxW - o.boxMinW) * rnd(97, n, 21);
    const h = o.boxMinH + (o.boxMaxH - o.boxMinH) * rnd(97, n, 22);
    return { w: Math.max(q * 2, Math.round(w / q) * q), h: Math.max(q * 2, Math.round(h / q) * q) };
  }

  // centred on the spot, snapped, never past the clip's edge
  boxAt(cx, cy, size) {
    const q = this.o.snap, cp = this.clipPx;
    const x = Math.min(Math.max(0, cx - size.w / 2), Math.max(0, cp - size.w));
    const y = Math.min(Math.max(0, cy - size.h / 2), Math.max(0, cp - size.h));
    return { x: Math.floor(x / q) * q, y: Math.floor(y / q) * q };
  }

  // a bright keyed cell, at least 40px from the last spot
  brightSpot(prev) {
    const cells = this.cells || [], cols = this.cols, cell = this.o.cell;
    const bright = [];
    for (let i = 0; i < cells.length; i++) { const ce = cells[i]; if (ce.a > 0.5 && ce.lum > 0.3) bright.push([i % cols, Math.floor(i / cols), ce.lum]); }
    const pool = bright.sort((a, b) => b[2] - a[2]).slice(0, Math.max(30, bright.length * 0.3 | 0));
    for (let tries = 0; tries < 12 && pool.length; tries++) {
      const c = pool[Math.floor(Math.random() * pool.length)];
      const p = { x: c[0] * cell + cell / 2, y: c[1] * cell + cell / 2 };
      if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 40) return p;
    }
    return null;
  }

  stepBoxes(dt) {
    const o = this.o;
    if (!this.centroid || o.boxes <= 0) { this.boxes = []; return; }
    // under reduced motion the boxes are placed once and stay
    if (!this.focus || (!this.still && this.t >= this.nextFocus)) {
      const p = this.brightSpot(this.focus);
      if (p) {
        if (this.focus) this.forceSpawn = true;
        this.focus = p;
        this.nextFocus = this.t + o.retargetMin + (o.retargetMax - o.retargetMin) * Math.random();
      }
    }
    const cur = this.focus || { x: this.centroid.x * o.cell, y: this.centroid.y * o.cell };
    if (!this.boxes.length) {
      this.spawnN = 0;
      const size = this.boxSize(this.spawnN++), p = this.boxAt(cur.x, cur.y, size);
      this.boxes.push({ ...p, ...size, vx: 0, vy: 0, tx: p.x, ty: p.y, born: this.t });
      this.anchor = cur;
    }
    const head = this.boxes[0];
    ({ x: head.tx, y: head.ty } = this.boxAt(cur.x, cur.y, head));
    if ((this.forceSpawn || Math.hypot(cur.x - this.anchor.x, cur.y - this.anchor.y) >= o.spawnDist) && o.boxes > 1) {
      this.forceSpawn = false;
      const size = this.boxSize(this.spawnN++), p = this.boxAt(cur.x, cur.y, size);
      this.boxes.unshift({ x: head.x, y: head.y, ...size, vx: head.vx, vy: head.vy, tx: p.x, ty: p.y, born: this.t });
      this.anchor = cur;
    }
    this.boxes.length = Math.min(this.boxes.length, o.boxes);
    const k = o.stiff, c = 2 * o.damp * k;
    this.boxes.forEach((b) => {
      b.vx += ((b.tx - b.x) * k * k - b.vx * c) * dt;
      b.vy += ((b.ty - b.y) * k * k - b.vy * c) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
    });
  }

  // boxes in slot space, upright, centred where their clip-space box lands once the clip
  // is banked; they grow from the top-left corner; lx, ly = clip-space corner for the tag
  boxRects(xf) {
    const o = this.o;
    return this.boxes.map((b) => {
      const k = o.appearDur > 0 ? Math.min(1, (this.t - b.born) / o.appearDur) : 1;
      const g = 1 - (1 - k) * (1 - k);
      const c = toSlot(xf, b.x + b.w / 2, b.y + b.h / 2);
      return { x: Math.round(c.x - b.w / 2), y: Math.round(c.y - b.h / 2), w: Math.round(b.w * g), h: Math.round(b.h * g), lx: b.x, ly: b.y };
    });
  }

  // the brighter, bolder reading inside each box, drawn in clip space (so it banks with
  // the butterfly) and clipped to the upright box carried back into the clip
  drawLens(rects, xf) {
    const o = this.o, cell = o.cell, cols = this.cols, cells = this.cells, ramp = o.ramp;
    if (!this.lensLayer) { this.lensLayer = document.createElement('canvas'); this.lctx = this.lensLayer.getContext('2d'); }
    const L = this.lensLayer, ctx = this.lctx;
    if (L.width !== this.clip.width) { L.width = this.clip.width; L.height = this.clip.height; }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.clipPx, this.clipPx);
    if (!cells) return;
    ctx.font = `700 ${Math.max(3, cell * 1.25)}px "Roboto Mono", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const r of rects) {
      if (r.w <= 0 || r.h <= 0) continue;
      const poly = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]].map(([x, y]) => toClip(xf, x, y));
      ctx.save();
      ctx.beginPath();
      poly.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath(); ctx.clip();
      const xs = poly.map((p) => p.x), ys = poly.map((p) => p.y);
      const c1 = Math.max(0, Math.floor(Math.min(...xs) / cell)), c2 = Math.min(cols - 1, Math.floor(Math.max(...xs) / cell));
      const r1 = Math.max(0, Math.floor(Math.min(...ys) / cell)), r2 = Math.min(this.rows - 1, Math.floor(Math.max(...ys) / cell));
      for (let row = r1; row <= r2; row++) for (let col = c1; col <= c2; col++) {
        const ce = cells[row * cols + col];
        if (!ce || ce.a < 0.05) continue;
        ctx.globalAlpha = Math.min(1, (0.35 + ce.lum * 0.8) * ce.a);
        ctx.fillStyle = this.color({ ...ce, lum: Math.min(1, ce.lum + 0.25) });
        ctx.fillText(ramp[Math.min(ramp.length - 1, ce.idx + 1) || ramp.length - 1], col * cell + cell / 2, row * cell + cell / 2);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // frames, tags and leader lines, upright in the slot
  drawFrames(rects) {
    const o = this.o, ctx = this.ctx;
    if (!rects.length) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.strokeStyle = o.ink; ctx.lineWidth = o.lineW; ctx.globalAlpha = 0.9;
    for (let i = 0; i < rects.length - 1; i++) {
      const [p, q] = nearestCorners(rects[i], rects[i + 1]);
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.font = `500 ${o.labelSize}px "Roboto Mono", monospace`;
    const bw = o.borderW;
    for (const r of rects) {
      ctx.strokeStyle = o.ink; ctx.lineWidth = bw;
      // drawn inside the box, so the border never grows it
      if (r.w > bw && r.h > bw) ctx.strokeRect(r.x + bw / 2, r.y + bw / 2, r.w - bw, r.h - bw);
      // the tag shows from the first frame, while the box is still growing
      const label = `${Math.round(r.lx)}, ${Math.round(r.ly)}`;
      const pad = 4, lw = ctx.measureText(label).width + pad * 2, lh = o.labelSize + 5;
      ctx.fillStyle = o.ink; ctx.fillRect(r.x, r.y, lw + bw, lh + bw);
      ctx.fillStyle = o.inkText; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(label, r.x + bw + pad, r.y + bw + lh / 2 + 0.5);
    }
  }
}

// clip space ↔ slot space (the clip is centred at xf.cx, xf.cy and banked by xf.ang)
function toSlot(xf, qx, qy) {
  const dx = qx - xf.half, dy = qy - xf.half, c = Math.cos(xf.ang), s = Math.sin(xf.ang);
  return { x: xf.cx + dx * c - dy * s, y: xf.cy + dx * s + dy * c };
}
function toClip(xf, px, py) {
  const dx = px - xf.cx, dy = py - xf.cy, c = Math.cos(xf.ang), s = Math.sin(xf.ang);
  return { x: xf.half + dx * c + dy * s, y: xf.half - dx * s + dy * c };
}

// the two closest corners of two boxes, for the leader line between them
function nearestCorners(a, b) {
  const ca = [[a.x, a.y], [a.x + a.w, a.y], [a.x, a.y + a.h], [a.x + a.w, a.y + a.h]];
  const cb = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]];
  let best = null, bd = Infinity;
  for (const p of ca) for (const q of cb) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = [p, q]; } }
  return best;
}

// seeded noise per cell and beat, so a scramble or a stray holds still between beats
function rnd(a, b, c = 0) {
  const h = (v) => {
    let x = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  };
  return (h(h(h(a | 0) ^ (b | 0)) ^ (c | 0)) % 100003) / 100003;
}

(function coreAscii() {
  const panel = document.querySelector('#cfField .cf__panel');
  const canvas = document.getElementById('cfPanelAscii');
  if (panel && canvas) new TrackingFX(panel, canvas);
})();
