// Faulty Terminal by David Haz (React Bits), adapted for the site's WebGL canvas.
// Source: https://github.com/DavidHDev/react-bits
/*
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. **You may not sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a substantially similar copy of them as a hosted service-whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images, videos, and audio files in any personal or commercial application, website, or product, including paid ones. **You may not sell or redistribute the exports on their own, either individually or as the product itself, such as a sound, texture, background, or template pack.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

import { createAtmosphere } from './hero-atmosphere.js?v=3';

const INTRO_SECONDS = 2;
const MAX_CLICKS = 4;
const CLICK_SECONDS = { glitch: 0.7, degauss: 1.6 };
const GLYPHS = { blocks: 0, dots: 1, characters: 2 };
const CLICKS = { none: 0, glitch: 1, degauss: 2 };

const FONT = [
  ['.###.', '#..##', '#.#.#', '##..#', '.###.'],
  ['..#..', '.##..', '..#..', '..#..', '.###.'],
  ['####.', '....#', '.###.', '#....', '#####'],
  ['####.', '....#', '.###.', '....#', '####.'],
  ['#..#.', '#..#.', '#####', '...#.', '...#.'],
  ['#####', '#....', '####.', '....#', '####.'],
  ['.###.', '#....', '####.', '#...#', '.###.'],
  ['#####', '....#', '...#.', '..#..', '..#..'],
  ['.###.', '#...#', '.###.', '#...#', '.###.'],
  ['.###.', '#...#', '.####', '....#', '.###.'],
  ['.###.', '#...#', '#####', '#...#', '#...#'],
  ['####.', '#...#', '####.', '#...#', '####.'],
  ['.####', '#....', '#....', '#....', '.####'],
  ['####.', '#...#', '#...#', '#...#', '####.'],
  ['#####', '#....', '####.', '#....', '#####'],
  ['#####', '#....', '####.', '#....', '#....'],
  ['.....', '..#..', '.###.', '..#..', '.....'],
  ['.....', '.....', '.###.', '.....', '.....'],
  ['.#...', '..#..', '...#.', '..#..', '.#...'],
  ['....#', '...#.', '..#..', '.#...', '#....'],
  ['.....', '#.#.#', '.###.', '#.#.#', '.....'],
  ['.....', '#####', '.....', '#####', '.....'],
  ['.....', '.....', '.....', '.....', '#####']
];

const FONT_BITS = FONT.map(rows =>
  rows.reduce((bits, row, r) => {
    let value = bits;
    for (let c = 0; c < 5; c++) if (row[c] === '#') value += 2 ** (r * 5 + c);
    return value;
  }, 0)
);

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const PATTERN = `
float time;

float noise(vec2 p) {
  return sin(p.x * 10.0) * sin(p.y * (3.0 + sin(time * 0.090909))) + 0.2;
}

mat2 rotate(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

float fbm(vec2 p) {
  p *= 1.1;
  float f = 0.0;
  float amp = 0.5 * uNoiseAmp;
  mat2 modify0 = rotate(time * 0.02);
  f += amp * noise(p);
  p = modify0 * p * 2.0;
  amp *= 0.454545;
  mat2 modify1 = rotate(time * 0.02);
  f += amp * noise(p);
  p = modify1 * p * 2.0;
  amp *= 0.454545;
  f += amp * noise(p);
  return f;
}

float pattern(vec2 p) {
  vec2 offset1 = vec2(1.0);
  vec2 offset0 = vec2(0.0);
  mat2 rot01 = rotate(0.1 * time);
  mat2 rot1 = rotate(0.1);
  vec2 q = vec2(fbm(p + offset1), fbm(rot01 * p + offset1));
  vec2 r = vec2(fbm(rot1 * q + offset0), fbm(q + offset0));
  return fbm(p + r);
}
`;

const CELL_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform float iTime;
uniform vec2 uGridMul;
uniform float uNoiseAmp;
uniform float uScale;
uniform vec2 uMouse;
uniform float uMouseStrength;
uniform float uUseMouse;
uniform float uPageLoadProgress;
uniform float uUsePageLoadAnimation;
uniform ivec2 uOrigin;
uniform sampler2D uPrev0;
uniform sampler2D uPrev1;
uniform float uDecay;
uniform float uFresh;
uniform float uHover;

layout(location = 0) out vec4 outRings;
layout(location = 1) out vec4 outExtra;
${PATTERN}
void main() {
  time = iTime * 0.333333;
  ivec2 texel = ivec2(gl_FragCoord.xy);
  vec2 grid = uGridMul * 15.0;
  vec2 s = vec2(texel + uOrigin) / grid;
  float intensity = pattern(s * 0.1) * 1.3 - 0.03;
  float lift = 0.0;
  float strike = 0.0;

  if (uUseMouse > 0.5) {
    vec2 mouseWorld = uMouse * uScale;
    float distToMouse = distance(s, mouseWorld);
    float mouseInfluence = exp(-distToMouse * 8.0) * uMouseStrength * 10.0;
    intensity += mouseInfluence;
    float ripple = sin(distToMouse * 20.0 - iTime * 5.0) * 0.1 * mouseInfluence;
    intensity += ripple;
    lift = mouseInfluence;
  }

  if (uUsePageLoadAnimation > 0.5) {
    float cellRandom = fract(sin(dot(s, vec2(12.9898, 78.233))) * 43758.5453);
    float cellDelay = cellRandom * 0.8;
    float cellProgress = clamp((uPageLoadProgress - cellDelay) / 0.2, 0.0, 1.0);
    float fadeAlpha = smoothstep(0.0, 1.0, cellProgress);
    intensity *= fadeAlpha;
    strike = sin(3.14159265 * cellProgress) * step(0.1, intensity);
  }

  vec4 on0 = step(vec4(0.1), intensity - vec4(0.0, 1.0, 2.0, 4.0) * 0.0625);
  vec2 on1 = step(vec2(0.1), intensity - vec2(5.0, 8.0) * 0.0625);
  float level = clamp((intensity - 0.1) / 0.6, 0.0, 1.0);
  float heat = max(clamp(lift / 3.0, 0.0, 1.0) * uHover, strike);

  vec4 prev0 = texelFetch(uPrev0, texel, 0) * (1.0 - uFresh);
  vec4 prev1 = texelFetch(uPrev1, texel, 0) * (1.0 - uFresh);
  vec4 fade0 = max(prev0 * uDecay - 1.0 / 255.0, 0.0);
  vec4 fade1 = max(prev1 * uDecay - 1.0 / 255.0, 0.0);

  outRings = max(on0, fade0);
  outExtra = vec4(max(on1, fade1.xy), max(level, fade1.z), max(heat, fade1.w));
}`;

const fontArray = `const uint FONT[${FONT_BITS.length}] = uint[${FONT_BITS.length}](${FONT_BITS.map(
  bits => `${bits}u`
).join(', ')});`;

const MAIN_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform float iTime;
uniform vec3 iResolution;
uniform float uScale;
uniform vec2 uGridMul;
uniform float uDigitSize;
uniform float uScanlineIntensity;
uniform float uGlitchAmount;
uniform float uFlickerAmount;
uniform float uChromaticAberration;
uniform float uDither;
uniform float uCurvature;
uniform vec3 uTint;
uniform vec3 uRevealBackground;
uniform vec3 uRevealArtwork;
uniform float uBrightness;
uniform float uLightMode;
uniform sampler2D uRings0;
uniform sampler2D uRings1;
uniform sampler2D uWordmark;
uniform vec2 uWordmarkSize;
uniform sampler2D uTiger;
uniform vec2 uRevealCenter;
uniform float uReveal;
uniform ivec2 uOrigin;
uniform ivec2 uCellCount;
uniform int uGlyphs;
uniform float uGlow;
uniform float uScramble;
uniform float uMouseGlow;
uniform float uVignette;
uniform vec4 uClicks[${MAX_CLICKS}];
uniform int uClickMode;
uniform float uClickSeconds;
uniform float uClock;

out vec4 outColor;

${fontArray}

float time;
float clickTear;
float clickSplit;
float pixelHeat;

float hash21(vec2 p) {
  p = fract(p * 234.56);
  p += dot(p, p + 34.56);
  return fract(p.x * p.y);
}

float hashCell(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

ivec2 cellTexel(vec2 cell) {
  return clamp(ivec2(cell) - uOrigin, ivec2(0), uCellCount - 1);
}

float ringValue(float n, vec4 r0, vec4 r1) {
  if (n < 0.5) return r0.x;
  if (n < 1.5) return r0.y;
  if (n < 2.5) return r0.z;
  if (n < 4.5) return r0.w;
  if (n < 5.5) return r1.x;
  return r1.y;
}

vec2 phosphorUV(vec2 cell, vec2 local, vec2 grid, float shift) {
  // Sample once per CRT subpixel. Undo the horizontal tear in the lookup
  // so the artwork stays fixed while the phosphor grid bends and shifts.
  vec2 center = cell + (floor(local * 5.0) + 0.5) / (5.0 * uDigitSize);
  return (center / grid - vec2(shift, 0.0)) / uScale;
}

bool insideImage(vec2 uv) {
  return all(greaterThanEqual(uv, vec2(0.0))) && all(lessThanEqual(uv, vec2(1.0)));
}

vec2 wordmarkPixel(vec2 uv) {
  if (uWordmarkSize.x <= 0.0) return vec2(0.0);
  vec2 markUV = (uv - 0.5) / uWordmarkSize + 0.5;
  if (!insideImage(markUV)) return vec2(0.0);
  return texture(uWordmark, vec2(markUV.x, 1.0 - markUV.y)).rg;
}

vec4 tigerPixel(vec2 uv) {
  // Figma's image fill bounds, normalized to the glass, including the top crop.
  vec2 topLeft = vec2(uv.x, 1.0 - uv.y);
  vec2 tigerUV = (topLeft - vec2(0.0507, -0.6429)) / vec2(0.9099, 1.736);
  if (!insideImage(tigerUV)) return vec4(0.0);
  return texture(uTiger, tigerUV);
}

float digit(vec2 p, float shift, bool revealTiger, out float tigerCoverage) {
  tigerCoverage = 0.0;
  vec2 grid = uGridMul * 15.0;
  vec2 cell = floor(p * grid);
  ivec2 texel = cellTexel(cell);
  vec4 r0 = texelFetch(uRings0, texel, 0);
  vec4 r1 = texelFetch(uRings1, texel, 0);
  float boost = 1.0 + r1.w * uMouseGlow * 1.3;
  pixelHeat = max(pixelHeat, r1.w);
  p = fract(p * grid);
  p *= uDigitSize;

  float px5 = p.x * 5.0;
  float py5 = (1.0 - p.y) * 5.0;
  float x = fract(px5);
  float y = fract(py5);
  float i = floor(py5) - 2.0;
  float j = floor(px5) - 2.0;
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);

  if (uGlyphs == 2) {
    float rate = 1.2 + r1.w * uScramble * 18.0;
    float phase = hashCell(cell * 1.37 + 4.1);
    float epoch = floor(iTime * rate + phase * 7.0);
    float pick = hashCell(cell + vec2(epoch * 0.731, epoch * 1.913));
    uint glyph = FONT[int(min(pick * float(FONT.length()), float(FONT.length()) - 1.0))];
    int bit = int(i + 2.0) * 5 + int(j + 2.0);
    float lit = float((glyph >> uint(clamp(bit, 0, 24))) & 1u);
    float glow = max(r0.x, r1.z);
    float shade = 0.35 + 0.65 * r1.z;
    return inside * lit * glow * shade * boost * (0.2 + y * 0.8) * (0.75 + x * 0.25);
  }

  float n = i * i + j * j;
  float on = ringValue(n, r0, r1);
  if (uGlyphs == 1) {
    vec2 d = vec2(x, y) - 0.5;
    float radius = 0.36 + 0.06 * on;
    float edge = fwidth(px5) * 0.75;
    float dot = 1.0 - smoothstep(radius - edge, radius + edge, length(d));
    return inside * on * dot * boost * (0.55 + 0.45 * (1.0 - length(d) / 0.5));
  }
  float brightness = on * (0.2 + y * 0.8) * (0.75 + x * 0.25);
  vec2 uv = phosphorUV(cell, p, grid, shift);
  if (revealTiger) {
    vec4 artwork = tigerPixel(uv);
    tigerCoverage = artwork.a;
    float tone = smoothstep(0.28, 0.88, dot(artwork.rgb, vec3(0.2126, 0.7152, 0.0722)));
    // Light fur and dark stripes modulate the same scan that drives the wordmark.
    float figure = on * mix(0.045, 1.27, tone) * (0.60 + 0.40 * y) * mix(0.35, 1.0, inside);
    return mix(inside * brightness, figure, artwork.a) * boost;
  }
  vec2 mark = wordmarkPixel(uv);
  float edge = smoothstep(0.02, 0.37, mark.y) * (1.0 - mark.x);
  float ambient = inside * brightness * (1.0 - 0.94 * edge);
  // The wordmark shares the scan's phosphor level, including fully dark cells.
  float lettering = on * (0.82 + 0.45 * on) * (0.60 + 0.40 * y) * mix(0.55, 1.0, inside);
  return mix(ambient, lettering, mark.x) * boost;
}

float onOff(float a, float b, float c) {
  return step(c, sin(iTime + a * cos(iTime * b))) * uFlickerAmount;
}

float displace(vec2 look) {
  float y = look.y - mod(iTime * 0.25, 1.0);
  float window = 1.0 / (1.0 + 50.0 * y * y);
  return sin(look.y * 20.0 + iTime) * 0.0125 * onOff(4.0, 2.0, 0.8) * (1.0 + cos(iTime * 60.0)) * window;
}

vec2 getLight(vec2 p, bool revealTiger, out float tigerCoverage) {
  tigerCoverage = 0.0;
  float bar = step(mod(p.y + time * 20.0, 1.0), 0.2) * 0.4 + 1.0;
  bar *= uScanlineIntensity;

  float shift = displace(p) * uGlitchAmount + clickTear;
  p.x += shift;

  const float off = 0.002;
  float middle = 0.0;
  float sum = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      float coverage;
      float light = digit(p + vec2(float(x), float(y)) * off, shift, revealTiger, coverage);
      sum += light;
      if (x == 0 && y == 0) {
        middle = light;
        tigerCoverage = coverage;
      }
    }
  }

  return vec2(0.9 * middle, sum * 0.1 * bar);
}

float glowAt(vec2 p) {
  vec2 grid = uGridMul * 15.0;
  vec2 cell = floor(p * grid);
  vec2 cellPx = iResolution.xy / (uScale * grid);
  float sigma = 0.5 * min(cellPx.x, cellPx.y);
  float center = 0.5 * min(1.0, 1.0 / max(uDigitSize, 0.001));
  float total = 0.0;
  for (int oy = -1; oy <= 1; oy++) {
    for (int ox = -1; ox <= 1; ox++) {
      vec2 c = cell + vec2(float(ox), float(oy));
      ivec2 texel = cellTexel(c);
      vec4 r0 = texelFetch(uRings0, texel, 0);
      vec4 r1 = texelFetch(uRings1, texel, 0);
      float emission = uGlyphs == 2
        ? max(r0.x, r1.z) * (0.35 + 0.65 * r1.z) * 0.45
        : (r0.x + 4.0 * (r0.y + r0.z + r0.w + r1.y) + 8.0 * r1.x) / 25.0;
      emission *= 1.0 + r1.w * uMouseGlow * 1.6;
      vec2 d = (p - (c + center) / grid) * iResolution.xy / uScale;
      total += emission * exp(-dot(d, d) / (2.0 * sigma * sigma));
    }
  }
  return total;
}

vec2 barrel(vec2 uv) {
  vec2 c = uv * 2.0 - 1.0;
  float r2 = dot(c, c);
  c *= 1.0 + uCurvature * r2;
  return c * 0.5 + 0.5;
}

float revealEdge(vec2 p) {
  if (uReveal <= 0.01) return -1.0;
  vec2 grid = uGridMul * 15.0;
  float shift = displace(p) * uGlitchAmount + clickTear;
  vec2 cell = floor((p + vec2(shift, 0.0)) * grid);
  vec2 uv = ((cell + 0.5) / grid - vec2(shift, 0.0)) / uScale;
  vec2 center = barrel(uRevealCenter);
  vec2 delta = (uv - center) * vec2(iResolution.z, 1.0);
  // Irregular clusters and single cells break up the moving edge on the CRT grid.
  float grain = hashCell(floor(cell / 3.0)) * 0.67 + hashCell(cell) * 0.33;
  float radius = (0.40 + (grain - 0.5) * 0.15) * uReveal;
  return radius - length(delta);
}

void main() {
  time = iTime * 0.333333;
  vec2 frameUV = gl_FragCoord.xy / iResolution.xy;
  vec2 uv = frameUV;

  if (uCurvature != 0.0) {
    uv = barrel(uv);
  }

  clickTear = 0.0;
  clickSplit = 0.0;
  if (uClickMode > 0) {
    for (int k = 0; k < ${MAX_CLICKS}; k++) {
      vec4 click = uClicks[k];
      if (click.w <= 0.0) continue;
      float age = uClock - click.z;
      if (age < 0.0 || age > uClickSeconds) continue;
      float life = age / uClickSeconds;
      float envelope = (1.0 - life) * (1.0 - life);
      if (uClickMode == 1) {
        float tick = floor(age * 30.0);
        float bands = 14.0 + 26.0 * hashCell(vec2(click.z, tick * 0.37));
        float row = floor(uv.y * bands);
        float pickRow = hashCell(vec2(row + tick * 7.0, click.z * 17.0));
        float torn = step(0.42, pickRow);
        float reach = exp(-abs(uv.y - click.y) * 2.5);
        float shift = (hashCell(vec2(row * 1.7 + tick, click.z)) - 0.5) * 0.22;
        clickTear += shift * torn * envelope * reach;
        clickSplit = max(clickSplit, envelope * reach * (0.4 + 0.6 * torn));
      } else {
        vec2 aspect = vec2(iResolution.x / iResolution.y, 1.0);
        vec2 delta = (uv - click.xy) * aspect;
        float dist = length(delta);
        float front = age * 1.6;
        float band = exp(-pow((dist - front) / 0.18, 2.0));
        float wave = sin((dist - front) * 40.0) * band;
        uv += delta / aspect * wave * 0.05 * envelope;
        clickSplit = max(clickSplit, envelope * band);
      }
    }
  }

  vec2 p = uv * uScale;
  float edge = revealEdge(p);
  bool revealTiger = edge >= 0.0;
  pixelHeat = 0.0;
  float tigerCoverage;
  vec2 lightG = getLight(p, revealTiger, tigerCoverage);
  float heat = pixelHeat;
  vec2 lightR = lightG;
  vec2 lightB = lightG;

  float split = uChromaticAberration + clickSplit * 6.0;
  if (split != 0.0) {
    vec2 ca = vec2(split) / iResolution.xy;
    float shiftedCoverage;
    lightR = getLight(p + ca, revealTiger, shiftedCoverage);
    lightB = getLight(p - ca, revealTiger, shiftedCoverage);
  }

  if (uGlow > 0.0) {
    float bloom = uGlow * 0.2 * glowAt(p);
    lightR.y += bloom;
    lightG.y += bloom;
    lightB.y += bloom;
  }

  vec3 core = vec3(lightR.x, lightG.x, lightB.x);
  vec3 halo = vec3(lightR.y, lightG.y, lightB.y);
  vec3 raw = core + halo;

  vec3 luma = vec3(0.2126, 0.7152, 0.0722);
  float peak = max(uTint.r, max(uTint.g, uTint.b));
  float phosphor = clamp(uGlow, 0.0, 1.0);
  vec3 vividTint = clamp(mix(vec3(dot(uTint, luma)), uTint, 1.0 + 0.8 * phosphor), 0.0, 1.0);
  vec3 coreTint = mix(uTint, vec3(peak), phosphor * 0.45 * smoothstep(0.45, 0.9, core));
  vec3 col = core * coreTint + halo * vividTint;
  col += (vec3(1.0) - uTint) * min(raw, vec3(1.0)) * heat * uMouseGlow * 0.6;
  col *= uBrightness;
  if (revealTiger) {
    float rim = 1.0 - smoothstep(0.0, 0.045, edge);
    vec3 light = raw * uBrightness * (1.14 + 0.09 * rim);
    col = min(light, vec3(1.0)) * mix(uRevealBackground, uRevealArtwork, tigerCoverage);
  }

  if (uVignette > 0.0) {
    float edge = 0.04 + 0.22 * uVignette;
    vec2 fade = smoothstep(vec2(0.0), vec2(edge), uv) * smoothstep(vec2(0.0), vec2(edge), 1.0 - uv);
    float mask = fade.x * fade.y;
    mask = mask * mask * (3.0 - 2.0 * mask);
    float keep = mix(1.0, mask, clamp(uVignette * 1.5, 0.0, 1.0));
    col *= keep;
    core *= keep;
    halo *= keep;
  }

  if (uLightMode > 0.5) {
    vec3 luma = vec3(0.2126, 0.7152, 0.0722);
    float lum = dot(uTint, luma);
    float peak = max(uTint.r, max(uTint.g, uTint.b));
    vec3 hue = uTint / max(peak, 0.0001);
    vec3 vivid = clamp(mix(vec3(dot(hue, luma)), hue, 1.6), 0.0, 1.0);
    vivid = clamp(vivid * (0.3 / max(dot(vivid, luma), 0.0001)), 0.0, 1.0);
    vec3 ink = mix(uTint, vivid, smoothstep(0.3, 0.6, lum));
    vec3 cover = (core * 1.15 + halo * 0.4) * uBrightness * (1.0 + heat * uMouseGlow * 0.4);
    if (uDither > 0.0) cover += (hash21(gl_FragCoord.xy) - 0.5) * (uDither * 0.003922);
    cover = clamp(cover, 0.0, 0.94);
    float alpha = max(cover.r, max(cover.g, cover.b));
    outColor = vec4(alpha - cover * (1.0 - ink), alpha);
    return;
  }

  if (uDither > 0.0) {
    float rnd = hash21(gl_FragCoord.xy);
    col += (rnd - 0.5) * (uDither * 0.003922);
  }

  // Keep the edge of the canvas dark under the curved glass clip.
  vec2 glassEdge = smoothstep(vec2(0.0035), vec2(0.009), min(frameUV, 1.0 - frameUV));
  col = clamp(col, 0.0, 1.0) * glassEdge.x * glassEdge.y;
  outColor = vec4(col, max(col.r, max(col.g, col.b)));
}`;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
};

const link = (gl, fragmentSource) => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.deleteProgram(program);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (!info) continue;
    const name = info.name.replace(/\[0\]$/, '');
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { program, uniforms };
};

// The phosphor preset supplied for the Hero.
const settings = {
  scale: 1.5,
  gridX: 30,
  gridY: 15,
  digitSize: 1.2,
  timeScale: 0.5,
  brightness: 1.08,
  glyphs: GLYPHS.blocks,
  glow: 0.82,
  persistence: 0.5,
  mouseReact: true,
  mouseStrength: 0.5,
  mouseGlow: 0.6,
  scramble: 0.5,
  curvature: 0.1,
  vignette: 0.16,
  clickEffect: CLICKS.glitch,
  clickSeconds: CLICK_SECONDS.glitch,
  scanlineIntensity: 0.3,
  glitchAmount: 1,
  flickerAmount: 1,
  noiseAmp: 1,
  chromaticAberration: 0,
  dither: 0,
  lightMode: false,
  pageLoadAnimation: true
};

const wordmarkMask = { width: 1182, height: 170, padding: 16 };

function makeWordmarkMask(parts) {
  const { width, height, padding } = wordmarkMask;
  const mask = document.createElement('canvas');
  mask.width = width + 2 * padding;
  mask.height = height + 2 * padding;
  const context = mask.getContext('2d');
  if (!context) return null;

  const partWidth = width * 0.48;
  parts.forEach((img, index) => {
    const partHeight = partWidth * img.naturalHeight / img.naturalWidth;
    const x = padding + (index === 0 ? 0 : width - partWidth);
    context.drawImage(img, x, padding + (height - partHeight) / 2, partWidth, partHeight);
  });

  const edge = document.createElement('canvas');
  edge.width = mask.width;
  edge.height = mask.height;
  const edgeContext = edge.getContext('2d');
  if (!edgeContext) return null;
  edgeContext.globalAlpha = 0.42;
  for (let y = -10; y <= 10; y += 10) {
    for (let x = -10; x <= 10; x += 10) edgeContext.drawImage(mask, x, y);
  }

  // Pack the glyph coverage and the neighboring-cell contrast in one texture.
  const pixels = context.getImageData(0, 0, mask.width, mask.height);
  const halo = edgeContext.getImageData(0, 0, mask.width, mask.height).data;
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = pixels.data[i + 3];
    pixels.data[i + 1] = halo[i + 3];
    pixels.data[i + 2] = 0;
    pixels.data[i + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  return mask;
}

function finishTerminalBoot(container, mode) {
  container.setAttribute('data-terminal-booted', mode);
  container.dispatchEvent(new Event('hero:terminal-ready'));
}

function renderTerminal(container, canvas) {
  const colors = getComputedStyle(container);
  const readTint = (name, fallback) => {
    const hex = colors.getPropertyValue(name).trim() || fallback;
    return [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);
  };
  const tint = readTint('--crt-tint', '#ffffff');
  const revealBackground = readTint('--crt-reveal-background', '#0a87fe');
  const revealArtwork = readTint('--crt-reveal-artwork', '#ff604c');
  const caseImage = container.parentElement;
  const whiteSpill = caseImage.querySelector('.hx__spill-white');
  const colorSpill = caseImage.querySelector('.hx__spill-color');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false
  });
  if (!gl) return null;
  const cellShader = link(gl, CELL_FRAGMENT);
  const mainShader = link(gl, MAIN_FRAGMENT);
  if (!cellShader || !mainShader) {
    gl.deleteProgram(cellShader?.program ?? null);
    gl.deleteProgram(mainShader?.program ?? null);
    return null;
  }
  const atmosphere = createAtmosphere(container);
  const cu = cellShader.uniforms;
  const mu = mainShader.uniforms;
  const vao = gl.createVertexArray();
  const wordmark = container.querySelector('.hx__wordmark');
  const wordmarkSize = [0, 0];
  let wordmarkReady = false;

  const makeTexture = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return texture;
  };
  const makeImageTexture = () => {
    const texture = makeTexture();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  };
  const targets = [0, 1].map(() => {
    const rings = makeTexture();
    const extra = makeTexture();
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rings, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, extra, 0);
    return { rings, extra, framebuffer };
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const wordmarkTexture = makeImageTexture();
  const tigerTexture = makeImageTexture();
  let tigerReady = false;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const view = { width: 1, height: 1, ratio: 1, columns: 1 };
  const cells = { x: 0, y: 0, w: 1, h: 1, key: '' };
  const pointer = { x: 0.5, y: 0.5, inside: false };
  const mouse = { x: 0.5, y: 0.5 };
  const reveal = { x: 0.5, y: 0.5, amount: 0 };
  const clicks = new Float32Array(MAX_CLICKS * 4);
  let clickIndex = 0;
  let clickUntil = 0;
  let clock = 0;
  let hover = 0;
  let current = 0;
  let fresh = true;
  let iTime = Math.random() * 100 * settings.timeScale;
  let introClock = settings.pageLoadAnimation && !motion.matches ? 0 : 1;
  let raf = 0;
  let last = 0;
  let nextFrame = 0;
  let frameInterval = 0;
  let visible = true;

  const layoutCells = s => {
    const reach = 1 + Math.max(0, s.curvature) * 2;
    const uvMin = 0.5 - 0.5 * reach;
    const uvMax = 0.5 + 0.5 * reach;
    const margin = 0.06 * Math.max(1, Math.abs(s.glitchAmount)) * Math.max(1, Math.abs(s.flickerAmount)) + 0.2;
    const gridX = s.gridX * view.columns;
    const x0 = Math.floor((uvMin * s.scale - margin) * gridX) - 2;
    const x1 = Math.floor((uvMax * s.scale + margin) * gridX) + 2;
    const y0 = Math.floor((uvMin * s.scale - margin) * s.gridY) - 2;
    const y1 = Math.floor((uvMax * s.scale + margin) * s.gridY) + 2;
    const key = `${x0}:${x1}:${y0}:${y1}`;
    if (key === cells.key) return;
    cells.key = key;
    cells.x = x0;
    cells.y = y0;
    cells.w = Math.max(1, Math.min(4096, x1 - x0 + 1));
    cells.h = Math.max(1, Math.min(4096, y1 - y0 + 1));
    for (const target of targets) {
      for (const texture of [target.rings, target.extra]) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cells.w, cells.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
    }
    fresh = true;
  };

  const stepCells = (s, decay) => {
    const source = targets[current];
    const target = targets[1 - current];
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.viewport(0, 0, cells.w, cells.h);
    gl.disable(gl.BLEND);
    gl.useProgram(cellShader.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, source.rings);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, source.extra);
    gl.uniform1i(cu.uPrev0, 0);
    gl.uniform1i(cu.uPrev1, 1);
    gl.uniform1f(cu.iTime, iTime);
    gl.uniform2f(cu.uGridMul, (s.gridX * view.columns) / 15, s.gridY / 15);
    gl.uniform1f(cu.uNoiseAmp, s.noiseAmp);
    gl.uniform1f(cu.uScale, s.scale);
    gl.uniform2f(cu.uMouse, mouse.x, mouse.y);
    gl.uniform1f(cu.uMouseStrength, s.mouseStrength);
    gl.uniform1f(cu.uUseMouse, s.mouseReact ? 1 : 0);
    gl.uniform1f(cu.uPageLoadProgress, introClock);
    gl.uniform1f(cu.uUsePageLoadAnimation, s.pageLoadAnimation ? 1 : 0);
    gl.uniform2i(cu.uOrigin, cells.x, cells.y);
    gl.uniform1f(cu.uDecay, decay);
    gl.uniform1f(cu.uFresh, fresh ? 1 : 0);
    gl.uniform1f(cu.uHover, hover);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    current = 1 - current;
    fresh = false;
  };

  const draw = () => {
    const s = settings;
    const source = targets[current];
    const revealAmount = tigerReady ? reveal.amount : 0;
    const pulse = motion.matches ? 1 : 1 + 0.035 * Math.sin(iTime * 3.1) + 0.02 * Math.sin(iTime * 7.4);
    const power = (0.24 + 0.76 * introClock) * pulse;
    // The light on the bezel uses the same pulse and reveal as the phosphor.
    if (whiteSpill && colorSpill) {
      const white = String(Math.round((0.48 - 0.26 * revealAmount) * power * 100) / 100);
      const color = String(Math.round(56 * revealAmount * power) / 100);
      if (whiteSpill.style.opacity !== white) whiteSpill.style.opacity = white;
      if (colorSpill.style.opacity !== color) colorSpill.style.opacity = color;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(mainShader.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, source.rings);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, source.extra);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, wordmarkTexture);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, tigerTexture);
    gl.uniform1i(mu.uRings0, 0);
    gl.uniform1i(mu.uRings1, 1);
    gl.uniform1i(mu.uWordmark, 2);
    gl.uniform2f(mu.uWordmarkSize, wordmarkReady ? wordmarkSize[0] : 0, wordmarkSize[1]);
    gl.uniform1i(mu.uTiger, 3);
    gl.uniform2f(mu.uRevealCenter, reveal.x, reveal.y);
    gl.uniform1f(mu.uReveal, revealAmount);
    gl.uniform1f(mu.iTime, iTime);
    gl.uniform3f(mu.iResolution, canvas.width, canvas.height, canvas.width / canvas.height);
    gl.uniform1f(mu.uScale, s.scale);
    gl.uniform2f(mu.uGridMul, (s.gridX * view.columns) / 15, s.gridY / 15);
    gl.uniform1f(mu.uDigitSize, s.digitSize);
    gl.uniform1f(mu.uScanlineIntensity, s.scanlineIntensity);
    gl.uniform1f(mu.uGlitchAmount, motion.matches ? 0 : s.glitchAmount);
    gl.uniform1f(mu.uFlickerAmount, motion.matches ? 0 : s.flickerAmount);
    gl.uniform1f(mu.uChromaticAberration, s.chromaticAberration);
    gl.uniform1f(mu.uDither, s.dither);
    gl.uniform1f(mu.uCurvature, s.curvature);
    gl.uniform3fv(mu.uTint, tint);
    gl.uniform3fv(mu.uRevealBackground, revealBackground);
    gl.uniform3fv(mu.uRevealArtwork, revealArtwork);
    gl.uniform1f(mu.uBrightness, s.brightness * pulse);
    gl.uniform1f(mu.uLightMode, s.lightMode ? 1 : 0);
    gl.uniform2i(mu.uOrigin, cells.x, cells.y);
    gl.uniform2i(mu.uCellCount, cells.w, cells.h);
    gl.uniform1i(mu.uGlyphs, s.glyphs);
    gl.uniform1f(mu.uGlow, s.glow);
    gl.uniform1f(mu.uScramble, s.scramble);
    gl.uniform1f(mu.uMouseGlow, s.mouseGlow);
    gl.uniform1f(mu.uVignette, s.vignette);
    gl.uniform4fv(mu.uClicks, clicks);
    gl.uniform1i(mu.uClickMode, s.clickEffect);
    gl.uniform1f(mu.uClickSeconds, s.clickSeconds);
    gl.uniform1f(mu.uClock, clock);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    atmosphere?.paint(clock, power, revealAmount, motion.matches);
  };

  const resize = () => {
    const s = settings;
    if (!container.clientWidth || !container.clientHeight) return;
    view.width = container.clientWidth;
    view.height = container.clientHeight;
    atmosphere?.resize();
    if (wordmark) {
      const box = wordmark.getBoundingClientRect();
      const { width, height, padding } = wordmarkMask;
      wordmarkSize[0] = box.width * (1 + 2 * padding / width) / view.width;
      wordmarkSize[1] = box.height * (1 + 2 * padding / height) / view.height;
    }
    view.ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    view.columns = Math.min(1, view.width / view.height / 1.5);
    canvas.width = Math.max(1, Math.round(view.width * view.ratio));
    canvas.height = Math.max(1, Math.round(view.height * view.ratio));
    layoutCells(s);
    stepCells(s, 0);
    draw();
    wake();
  };

  const frame = now => {
    raf = 0;
    if (!canAnimate()) return;
    const interacting = introClock < 1 || pointer.inside || reveal.amount > 0.02 || clock < clickUntil;
    const interval = 1000 / (interacting ? 60 : 30);
    if (frameInterval !== interval) {
      frameInterval = interval;
      nextFrame = now;
    }
    raf = requestAnimationFrame(frame);
    if (now + 0.5 < nextFrame) return;
    nextFrame = Math.max(nextFrame + interval, now);

    const s = settings;
    const elapsed = last ? Math.max(0, (now - last) / 1000) : 1 / 60;
    const dt = clamp(elapsed, 0.001, 1 / 20);
    last = now;
    clock += dt;
    iTime += dt * s.timeScale;
    const targetX = pointer.inside ? pointer.x : 0.5;
    const targetY = pointer.inside ? pointer.y : 0.5;
    const follow = 1 - Math.exp(-dt / (pointer.inside ? 0.19988 : 0.6));
    mouse.x += (targetX - mouse.x) * follow;
    mouse.y += (targetY - mouse.y) * follow;
    hover += ((pointer.inside ? 1 : 0) - hover) * (1 - Math.exp(-dt / 0.35));
    if (pointer.inside) {
      const track = 1 - Math.exp(-elapsed / 0.065);
      reveal.x += (pointer.x - reveal.x) * track;
      reveal.y += (pointer.y - reveal.y) * track;
    }
    reveal.amount += ((pointer.inside ? 1 : 0) - reveal.amount) * (1 - Math.exp(-elapsed / 0.12));
    for (let k = 0; k < MAX_CLICKS; k++) {
      if (clicks[k * 4 + 3] > 0 && clock - clicks[k * 4 + 2] > s.clickSeconds) clicks[k * 4 + 3] = 0;
    }
    const decay = s.persistence > 0 ? Math.exp(-dt / (0.08 + s.persistence * 1.4)) : 0;
    stepCells(s, decay);
    draw();
    if (introClock < 1) introClock = Math.min(1, introClock + dt / INTRO_SECONDS);
  };

  function canAnimate() {
    return visible && !document.hidden && !motion.matches &&
      !document.documentElement.classList.contains('is-intro-hold');
  }

  function wake() {
    if (!raf && canAnimate()) {
      last = 0;
      nextFrame = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  const locate = event => {
    const bounds = container.getBoundingClientRect();
    return {
      x: clamp((event.clientX - bounds.left) / bounds.width, 0, 1),
      y: clamp(1 - (event.clientY - bounds.top) / bounds.height, 0, 1)
    };
  };

  const listeners = new AbortController();
  const passive = { passive: true, signal: listeners.signal };
  document.addEventListener('hero:reveal', wake, passive);
  const pointAtScreen = event => {
    if (event.pointerType === 'touch') return;
    const point = locate(event);
    if (!pointer.inside && reveal.amount < 0.02) Object.assign(reveal, point);
    Object.assign(pointer, point, { inside: true });
    if (motion.matches) {
      Object.assign(reveal, point, { amount: 1 });
      draw();
    }
    wake();
  };
  const leaveScreen = () => {
    pointer.inside = false;
    if (motion.matches) {
      reveal.amount = 0;
      draw();
    }
  };
  container.addEventListener('pointerenter', pointAtScreen, passive);
  container.addEventListener('pointermove', pointAtScreen, passive);
  container.addEventListener('pointerleave', leaveScreen, passive);
  container.addEventListener('pointercancel', leaveScreen, passive);
  container.addEventListener('pointerdown', event => {
    if (motion.matches || event.button !== 0) return;
    const { x, y } = locate(event);
    clicks.set([x, y, clock, 1], clickIndex * 4);
    clickIndex = (clickIndex + 1) % MAX_CLICKS;
    clickUntil = clock + settings.clickSeconds;
    wake();
  }, passive);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pointer.inside = false;
      reveal.amount = 0;
    } else if (motion.matches) {
      draw();
    } else {
      wake();
    }
  }, passive);
  motion.addEventListener('change', () => {
    if (motion.matches) {
      introClock = 1;
      clicks.fill(0);
      clickUntil = 0;
      mouse.x = mouse.y = 0.5;
      hover = 0;
      Object.assign(reveal, { x: pointer.x, y: pointer.y, amount: pointer.inside ? 1 : 0 });
    }
    resize();
  }, passive);

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    if (visible) wake();
    else leaveScreen();
  });
  intersection.observe(container);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();
  container.setAttribute('data-terminal-ready', '');

  const parts = wordmark ? [...wordmark.querySelectorAll('img')] : [];
  const wordmarkBuilt = parts.length === 2
    ? Promise.all(parts.map(img => img.decode())).then(() => {
      if (listeners.signal.aborted) return;
      const mask = makeWordmarkMask(parts);
      if (!mask) return;

      gl.bindTexture(gl.TEXTURE_2D, wordmarkTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      wordmarkReady = true;
      draw();
      container.setAttribute('data-terminal-wordmark', '');
    }) : Promise.resolve();
  const tiger = new Image();
  tiger.src = new URL('./assets/home/hero-tiger.png', import.meta.url).href;
  const tigerBuilt = tiger.decode().then(() => {
    if (listeners.signal.aborted) return;
    gl.bindTexture(gl.TEXTURE_2D, tigerTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tiger);
    tigerReady = true;
    draw();
  });
  Promise.allSettled([wordmarkBuilt, tigerBuilt]).then(() => {
    if (listeners.signal.aborted) return;
    finishTerminalBoot(container, 'webgl');
  });

  return () => {
    container.removeAttribute('data-terminal-ready');
    container.removeAttribute('data-terminal-wordmark');
    whiteSpill?.style.removeProperty('opacity');
    colorSpill?.style.removeProperty('opacity');
    atmosphere?.dispose();
    cancelAnimationFrame(raf);
    listeners.abort();
    resizeObserver.disconnect();
    intersection.disconnect();
    for (const target of targets) {
      gl.deleteTexture(target.rings);
      gl.deleteTexture(target.extra);
      gl.deleteFramebuffer(target.framebuffer);
    }
    gl.deleteTexture(wordmarkTexture);
    gl.deleteTexture(tigerTexture);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(cellShader.program);
    gl.deleteProgram(mainShader.program);
  };
}

const container = document.getElementById('heroTerminal');
const canvas = container?.querySelector('canvas');
if (canvas) {
  let dispose = renderTerminal(container, canvas);
  if (!dispose) finishTerminalBoot(container, 'fallback');
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    dispose?.();
    dispose = null;
    finishTerminalBoot(container, 'fallback');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    dispose = renderTerminal(container, canvas);
    if (!dispose) finishTerminalBoot(container, 'fallback');
  });
}
