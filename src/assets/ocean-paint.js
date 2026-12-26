/* ==================================================================
   The three paintings behind ocean.js, as WebGL shaders.
   ------------------------------------------------------------------
   RELIEF  The shape of the sea bed, reefs and rocks.
   GROUND  The same, coloured and lit by a sun at the upper left, with
           cast shadows. Both are painted once per window size.
   WATER   Painted every frame: clear water over the ground, deeper and
           bluer with depth, plus light, foam and fish. Behind the text
           it settles into calm water of a single tone.

   Lengths are CSS pixels. Height 0 is the waterline.
   ================================================================== */

export const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`

const COMMON = `
precision highp float;
uniform sampler2D grain; // 256 x 256 random values
uniform vec2 size;       // window
uniform float scale;     // canvas pixels per CSS pixel
uniform vec2 text;       // the column text sits in: centre x and half width

vec4 rand4(vec2 p) { return texture2D(grain, (floor(p) + 0.5) / 256.0); }

/* Heights span -128 to 128, packed in two bytes. */
float unpackHeight(vec4 t) { return (t.r * 65280.0 + t.g * 255.0) / 256.0 - 128.0; }

/* How far to the side of the text: 0 beside it, 1 at the edge of the window. */
float outside(vec2 px) { return max(abs(px.x - text.x) - text.y, 0.0) / (0.5 * size.x - text.y); }
`

/* Smooth enough to light: the texture unit's own blending is too coarse. */
const FINE_NOISE = `
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(rand4(i).r, rand4(i + vec2(1, 0)).r, f.x),
             mix(rand4(i + vec2(0, 1)).r, rand4(i + vec2(1, 1)).r, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; }
  return v / 0.97;
}
`

export const RELIEF = COMMON + FINE_NOISE + `
/* Split stone: tilted slabs with cracks between them. x = height, y = crack. */
vec2 slabs(vec2 p) {
  p += 0.35 * (vec2(noise(p * 1.7), noise(p * 1.7 + 9.0)) - 0.5);
  vec2 i = floor(p), f = fract(p);
  float a = 8.0, b = 8.0, h = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec4 r = rand4(i + g);
    vec2 v = g + 0.1 + 0.8 * r.xy - f;
    float d = dot(v, v);
    if (d < a) { b = a; a = d; h = r.z + dot(v, r.wy - 0.5) * 1.5; } else if (d < b) b = d;
  }
  return vec2(h, smoothstep(0.10, 0.0, sqrt(b) - sqrt(a)));
}

/* Boulders scattered through open water, in loose groups, clear of the text. */
float boulders(vec2 px, float cell, float seed, float odds) {
  float top = -200.0;
  vec2 i = floor(px / cell);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 id = i + vec2(x, y) + seed;
    vec4 r = rand4(id), s = rand4(id + 91.0);
    vec2 c = (i + vec2(x, y) + 0.2 + 0.6 * r.xy) * cell;
    float R = cell * mix(0.20, 0.50, s.x * s.x);
    float group = smoothstep(0.36, 0.60, noise(c / 170.0 + seed));
    if (r.z > odds * (0.3 + group) || abs(c.x - text.x) < text.y + R + 24.0) continue;
    vec2 q = (px - c) / R;
    q += 0.34 * (vec2(noise(px / R * 1.3), noise(px / R * 1.3 + 40.0)) - 0.5);
    float k = 0.0;
    for (int n = 0; n < 7; n++) {
      float t = (float(n) + 0.7 * rand4(id + float(n) * 3.0).x) * 0.8976 + s.y * 6.28;
      k = max(k, dot(q, vec2(cos(t), sin(t))) * (0.92 + 0.45 * rand4(id + float(n) * 5.0).y));
    }
    float h = min((1.0 - k) * 1.5, 0.52 + 0.45 * dot(q, s.zw - 0.5) + 0.18 * (1.0 - k));
    top = max(top, h * R);
  }
  return top;
}

void main() {
  vec2 px = gl_FragCoord.xy / scale;

  // Sea bed: broad banks and hollows, level under the text.
  float away = smoothstep(0.05, 0.60, outside(px));
  float bank = smoothstep(0.30, 0.70, fbm(px / 260.0 + 3.0));
  float h = -mix(34.0, mix(66.0, 11.0, bank) + 9.0 * (fbm(px / 60.0) - 0.5), away);

  // Reefs: broken dark patches lying on the banks.
  float patches = fbm(px / 85.0 + 60.0) + 0.22 * (fbm(px / 16.0) - 0.5);
  float reef = smoothstep(0.515, 0.55, patches) * away;
  h += reef * 6.0 * (0.4 + fbm(px / 13.0));

  // Rocks, split and pitted.
  float rock = 0.0;
  vec2 big = slabs(px / 21.0), small = slabs(px / 7.5 + 30.0);
  float stone = 5.0 * big.x + 1.7 * small.x - 2.6 * big.y - 0.9 * small.y;
  float b = max(boulders(px, 112.0, 0.0, 0.13), boulders(px, 44.0, 17.0, 0.07));
  b += (stone - 2.0) * 0.55;
  if (b < 0.0) b *= 0.42; // stone spreads out under water
  if (b > h) { h = b; rock = 1.0; }

  float v = clamp(h + 128.0, 0.0, 255.99);
  gl_FragColor = vec4(floor(v) / 255.0, fract(v), 0.5 * rock + 0.49 * reef, 1.0);
}`

export const GROUND = COMMON + FINE_NOISE + `
uniform sampler2D relief;

float heightAt(vec2 px) { return unpackHeight(texture2D(relief, px / size)); }

void main() {
  vec2 px = gl_FragCoord.xy / scale;
  vec4 here = texture2D(relief, px / size);
  float h = unpackHeight(here);
  bool rock = here.b > 0.495;
  float reef = rock ? 0.0 : here.b / 0.49;
  float e = 1.0 / scale;
  vec3 n = normalize(vec3(heightAt(px - vec2(e, 0)) - heightAt(px + vec2(e, 0)),
                          heightAt(px - vec2(0, e)) - heightAt(px + vec2(0, e)), 2.0 * e));
  vec3 sun = normalize(vec3(-0.62, 0.70, 0.80));
  float lit = dot(n, sun);

  // March towards the sun to see what stands in the way, and look around for hollows.
  float shade = 0.0, hollow = 0.0;
  for (int i = 1; i <= 30; i++) {
    float s = float(i) * 1.25;
    shade = max(shade, (heightAt(px + normalize(sun.xy) * s) - h - s * 0.80) / (0.6 + s * 0.05));
  }
  for (int i = 0; i < 12; i++) {
    float t = float(i) * 2.4;
    float s = 1.5 + float(i) * 0.7;
    hollow += clamp((heightAt(px + s * vec2(cos(t), sin(t))) - h) / s, 0.0, 1.0);
  }
  shade = clamp(shade, 0.0, 1.0);
  hollow /= 12.0;

  // Brush: a little unevenness in where one tone ends and the next begins.
  float brush = fbm(px / 9.0) - 0.5, fleck = fbm(px / 2.6) - 0.5, wash = fbm(px / 60.0) - 0.5;
  vec3 c;
  if (rock) {
    // Four tones, like gouache: shadow, half shadow, body, sunlit edge.
    float v = lit * (1.0 - 0.80 * shade) - 0.75 * hollow + 0.30 * brush + 0.16 * fleck;
    vec3 t0 = vec3(0.265, 0.300, 0.400);
    vec3 t1 = vec3(0.500, 0.510, 0.560);
    vec3 t2 = vec3(0.805, 0.760, 0.690);
    vec3 t3 = vec3(0.985, 0.955, 0.880);
    c = mix(t0, t1, smoothstep(0.02, 0.16, v));
    c = mix(c, t2, smoothstep(0.30, 0.42, v));
    c = mix(c, t3, smoothstep(0.66, 0.80, v));
    c *= 1.0 + 0.16 * wash + 0.10 * fleck;
    c = mix(c, c * vec3(1.08, 0.98, 0.84), smoothstep(0.05, 0.25, wash) * 0.8);
    // Wet and dark up to the splash line.
    c *= mix(vec3(0.50, 0.55, 0.60), vec3(1.0), smoothstep(0.5, 4.0, h + 3.0 * brush));
    if (h < 0.0) c = mix(c, vec3(0.09, 0.36, 0.45), 0.90);
  } else {
    c = vec3(0.98, 0.93, 0.78); // pale sand
    c *= 1.0 + 0.07 * wash + 0.06 * fleck + 0.05 * step(0.24, fleck) - 0.16 * step(0.31, -fleck);
    c *= 0.80 + 0.32 * smoothstep(0.35, 0.80, lit);
    vec3 weed = mix(vec3(0.06, 0.20, 0.31), vec3(0.20, 0.38, 0.42), smoothstep(0.35, 0.75, lit + brush * 0.8));
    c = mix(c, weed, reef * 0.92);
    c *= mix(vec3(1.0), vec3(0.50, 0.58, 0.76), max(shade, hollow * 1.1));
  }

  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`


export const WATER = COMMON + `
uniform sampler2D relief;
uniform sampler2D painted;
uniform sampler2D fish;
uniform float day;   // 0 = dark theme, 1 = light theme
uniform vec3 fishAt; // texture width, then where the left and right strips start
uniform vec2 strip;   // fish are drawn left of x and right of y
uniform float time;

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture2D(grain, (i + f + 0.5) / 256.0).r;
}
float fbm(vec2 p) {
  return 0.55 * noise(p) + 0.30 * noise(mat2(1.6, 1.2, -1.2, 1.6) * p) + 0.15 * noise(mat2(1.4, -3.7, 3.7, 1.4) * p);
}

/* Distance to the nearest wall between drifting cells: 0 on the wall. */
float web(vec2 p, float t) {
  vec2 i = floor(p), f = fract(p);
  float a = 8.0, b = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec2 r = g + 0.5 + 0.42 * sin(t + 6.2831 * rand4(i + g).rg) - f;
    float d = dot(r, r);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return sqrt(b) - sqrt(a);
}

/* Distance to the middle of the nearest drifting bubble. */
float bubble(vec2 p, float t) {
  vec2 i = floor(p), f = fract(p);
  float a = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec2 r = g + 0.5 + 0.34 * sin(t + 6.2831 * rand4(i + g).rg) - f;
    a = min(a, dot(r, r));
  }
  return sqrt(a);
}

/* Still water for the text: deep blue in the dark theme, bright sandy
   shallows in the light one. Swell and light stay in a narrow range of tone. */
vec3 stillWater(float hush, float rays) {
  vec3 deepBlue = mix(vec3(0.008, 0.120, 0.300), vec3(0.012, 0.205, 0.420), hush) + rays * vec3(0.004, 0.030, 0.045);
  vec3 shallows = mix(vec3(0.600, 0.900, 0.890), vec3(0.760, 0.960, 0.930), hush) + rays * vec3(0.110, 0.045, 0.050);
  return mix(deepBlue, shallows, day);
}

/* Brush strokes on the surface: dark below 0.4, light above 0.6. */
float strokes(vec2 along) {
  float ink = noise(vec2(along.x * 2.3, along.y * 10.0) + vec2(time * 0.10, time * 0.22));
  return 0.6 * ink + 0.4 * noise(vec2(along.x * 5.0, along.y * 23.0) + vec2(-time * 0.16, time * 0.30));
}

void main() {
  vec2 px = gl_FragCoord.xy / scale;
  vec2 uv = px / size;
  vec4 r = texture2D(relief, uv);
  float h = unpackHeight(r);
  if (h > 3.0) { gl_FragColor = texture2D(painted, uv); return; }

  vec2 p = px / 100.0;
  // 1 behind the text, easing to 0 in open water, with a wandering edge.
  float side = outside(px);
  float wander = (fbm(p * 0.55 + 0.02 * time) - 0.5) * smoothstep(0.0, 0.35, side);
  float calm = 1.0 - smoothstep(0.04, 0.62, side + 0.9 * wander);
  float near = 1.0 - smoothstep(0.10, 1.0, side + 1.1 * wander);
  float tide = 0.9 * sin(time * 0.75 + 5.0 * noise(p * 0.8)) + 0.5 * sin(time * 0.31);
  float depth = tide - h;
  if (depth < 0.0) { gl_FragColor = texture2D(painted, uv); return; }

  // The surface tilts; what lies below shifts with it, more the deeper it is.
  vec2 drift = vec2(0.05, -0.08) * time;
  vec2 tilt = vec2(fbm(p * 2.6 + drift), fbm(p * 2.6 + 31.0 - drift.yx)) - 0.5;
  tilt += 0.45 * (vec2(noise(p * 9.0 + drift * 3.0), noise(p * 9.0 + 17.0 - drift * 2.6)) - 0.5);
  vec2 q = p + tilt * 0.30;
  vec2 along = mat2(0.94, 0.34, -0.34, 0.94) * (p + tilt * 0.25);
  float swell = fbm(p * 0.9 + drift * 0.5) - 0.5;
  float hush = clamp(0.5 + 1.5 * swell + 0.5 * tilt.x, 0.0, 1.0);

  // Most of the page is still water, and needs none of the work below.
  if (calm > 0.996) {
    vec3 c = stillWater(hush, smoothstep(0.16, 0.0, web(q * 3.1, time * 0.8)) * 0.85);
    float ink = strokes(along);
    float stir = mix(0.14, 0.30, day);
    c = mix(c, c * vec3(0.62, 0.80, 0.90), smoothstep(0.40, 0.32, ink) * stir * mix(0.55, 0.30, day));
    c = mix(c, vec3(0.46, 0.84, 0.95), smoothstep(0.62, 0.69, ink) * stir * 0.25);
    gl_FragColor = vec4(c, 1.0);
    return;
  }

  float give = min(depth * 0.9, 13.0);
  vec2 seen = px + tilt * give;
  vec3 bed = texture2D(painted, seen / size).rgb;
  float deep = max(0.0, tide - unpackHeight(texture2D(relief, seen / size)));

  // Sunlight gathered into lines on the bed, where it is shallow enough to reach.
  float net = web(q * 3.1, time * 0.8);
  float net2 = web(q * 5.3 + 8.0, -time * 0.9);
  float rays = smoothstep(0.16, 0.0, net) * 0.7 + smoothstep(0.14, 0.0, net2) * 0.35;
  bed *= 0.93 + rays * 0.42 * exp(-deep * 0.045) * smoothstep(0.0, 6.0, deep);

  // Water takes the red out first, then everything, leaving its own colour.
  float far = clamp((deep + 26.0 * swell) / 62.0, 0.0, 1.0);
  far = mix(far, floor(far * 6.0 + 0.5 + 0.9 * tilt.x) / 6.0, 0.45);
  far = mix(far, mix(0.92, 0.10, day), near * 0.85); // towards the tone behind the text
  vec3 body = mix(vec3(0.360, 0.830, 0.770), vec3(0.070, 0.640, 0.710), smoothstep(0.0, 0.36, far));
  body = mix(body, vec3(0.025, 0.440, 0.690), smoothstep(0.34, 0.72, far));
  body = mix(body, vec3(0.018, 0.225, 0.545), smoothstep(0.68, 1.0, far));
  body *= mix(0.90, 1.06, day);
  vec3 clear = exp(-deep * vec3(0.105, 0.030, 0.027));
  vec3 c = bed * clear + body * (1.0 - exp(-deep * 0.062));

  c = mix(c, stillWater(hush, rays), calm);
  float lively = 1.0 - calm;
  float stir = 1.0 - mix(0.86, 0.70, day) * calm;

  // Fish, tinted by the water above them. They fade out before the shallows.
  float dry = 1.0; // less paint on top of a fish
  bool left = px.x < 0.5 * size.x;
  if (left ? px.x < strip.x : px.x > strip.y) {
    vec2 at = px + tilt * 9.0;
    vec4 f = texture2D(fish, vec2(at.x - (left ? fishAt.y : fishAt.z), at.y) / vec2(fishAt.x, size.y));
    f *= smoothstep(5.0, 14.0, depth) * lively;
    c = c * (1.0 - f.a) + (f.rgb * (0.96 + 0.22 * rays) * 0.92 + body * f.a * 0.08);
    dry = 1.0 - 0.75 * f.a;
  }

  // The surface: brush strokes of sky, and darker troughs between them.
  float ink = strokes(along);
  float reach = smoothstep(4.0, 30.0, depth) * stir;
  float where = smoothstep(0.38, 0.60, fbm(p * 0.8 + 12.0 - drift * 0.4));
  c = mix(c, c * vec3(0.62, 0.80, 0.90), smoothstep(0.40, 0.32, ink) * reach * mix(0.55, 0.55 - 0.25 * calm, day));
  c = mix(c, vec3(0.46, 0.84, 0.95), smoothstep(0.62, 0.69, ink) * reach * (0.10 + 0.30 * where) * dry);
  c = mix(c, vec3(1.0), smoothstep(0.765, 0.80, ink) * reach * where * 0.75 * dry * lively);

  // Foam. Long waves cross the sea, breaking in places and leaving lace behind.
  float rough = fbm(p * 5.0 + tilt) - 0.5;
  vec2 l = p + 0.16 * (vec2(noise(p * 4.0 + drift), noise(p * 4.0 + 23.0 - drift)) - 0.5);
  float foam = 0.0;
  if (lively > 0.01) {
    // A sheet of foam with round holes, which open up as it gets older.
    float holes = min(bubble(l * 6.5 + 3.0, time * 0.45), 0.10 + 1.0 * bubble(l * 13.0, time * 0.6));
    float torn = smoothstep(0.34, 0.60, noise(p * 3.3 + 40.0 - drift));
    float gap = mod(dot(px, vec2(-0.42, 0.91)) + 90.0 * fbm(p * 0.55) + 26.0 * rough + 9.0 * tilt.y + time * 13.0, 290.0);
    float broken = smoothstep(0.50, 0.66, fbm(p * 0.95 + 50.0 + vec2(0.02, 0.05) * time)) * lively;
    foam = smoothstep(2.6, 1.4, abs(gap - 1.5)) * smoothstep(0.1, 0.5, broken);
    float age = gap / (22.0 + 48.0 * torn);
    float sheet = smoothstep(0.0, 1.5, gap) * (1.0 - smoothstep(0.75, 1.0, age)) * smoothstep(0.0, 0.4, broken);
    float hole = mix(0.16, 0.66, sqrt(clamp(age, 0.0, 1.0)));
    foam = max(foam, 0.90 * sheet * smoothstep(hole, hole + 0.09, holes));
    // Swash around every rock.
    float edge = depth + 2.2 * rough;
    foam = max(foam, smoothstep(1.5, 0.7, edge));
    foam = max(foam, 0.45 * smoothstep(3.6, 1.6, edge + 1.6 * torn));
  }

  c = mix(c, mix(vec3(0.90, 0.97, 1.0), vec3(1.0), day), foam * 0.94 * (0.4 + 0.6 * dry));
  c = mix(texture2D(painted, uv).rgb, c, smoothstep(0.0, 0.5, depth));
  gl_FragColor = vec4(c, 1.0);
}`
