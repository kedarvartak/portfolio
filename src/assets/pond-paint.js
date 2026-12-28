/* ==================================================================
   The koi pond, as three WebGL shaders. background.js runs them.
   ------------------------------------------------------------------
   RELIEF  A bed of pebbles, with a few smooth stones by the edges.
   GROUND  The same, coloured, lit and shaded.
   LIVE    Painted every frame: still, dark water with rings spreading
           over it, the evening sky on its surface, and koi. Behind the
           text it settles into a single tone.
   ================================================================== */

import { COMMON, FINE_NOISE, LIVE_TOOLS } from './paint-common.js'

export const RELIEF = COMMON + FINE_NOISE + `
/* Rounded pebbles, packed together. x = height, y = a value for its colour. */
vec2 pebbles(vec2 p) {
  p += 0.10 * (vec2(noise(p * 1.4), noise(p * 1.4 + 9.0)) - 0.5);
  vec2 i = floor(p), f = fract(p);
  float a = 8.0, b = 8.0;
  vec4 id = vec4(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec4 r = rand4(i + g);
    vec2 v = g + 0.24 + 0.52 * r.xy - f;
    float d = dot(v, v);
    if (d < a) { b = a; a = d; id = r; } else if (d < b) b = d;
  }
  float round_ = 1.0 - sqrt(a) / (0.44 + 0.20 * id.x);
  float dome = clamp(min((sqrt(b) - sqrt(a)) * 1.9, round_ * 1.7), 0.0, 1.0);
  return vec2(sqrt(dome * (2.0 - dome)) * (0.55 + 0.45 * id.z), id.w);
}

/* Smooth river stones standing in the water, thicker towards the window's edge.
   x = height, y = a value for its colour. */
vec2 stones(vec2 px, float cell, float seed, float odds) {
  vec2 top = vec2(-200.0, 0.0);
  vec2 i = floor(px / cell);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 id = i + vec2(x, y) + seed;
    vec4 r = rand4(id), s = rand4(id + 53.0);
    vec2 c = (i + vec2(x, y) + 0.2 + 0.6 * r.xy) * cell;
    float R = cell * mix(0.24, 0.52, s.x);
    if (r.z > odds * smoothstep(0.35, 0.95, outside(c)) || abs(c.x - text.x) < text.y + R + 30.0) continue;
    float t = s.y * 6.2831;
    vec2 q = mat2(cos(t), sin(t), -sin(t), cos(t)) * (px - c) / R;
    q.y *= 1.15 + 0.5 * s.z;
    q += 0.20 * (vec2(noise(px / R * 0.9 + seed), noise(px / R * 0.9 + 40.0)) - 0.5);
    float k = length(q);
    float h = R * 0.42 * (1.0 - pow(k, 2.6));
    if (h > top.x) top = vec2(h, s.w);
  }
  return top;
}

void main() {
  vec2 px = gl_FragCoord.xy / scale;
  float away = smoothstep(0.05, 0.70, outside(px));
  float h = -mix(46.0, mix(44.0, 22.0, smoothstep(0.30, 0.70, fbm(px / 190.0 + 5.0))), away);

  vec2 big = pebbles(px / 21.0), small = pebbles(px / 9.0 + 30.0);
  bool large = big.x > 0.25 && noise(px / 70.0 + 70.0) > 0.42;
  h += large ? 8.0 * big.x : 3.4 * small.x;
  float tint = 0.48 * (large ? big.y : small.y);

  vec2 s = stones(px, 128.0, 5.0, 0.36);
  vec2 s2 = stones(px, 54.0, 23.0, 0.17);
  if (s2.x > s.x) s = s2;
  s.x += 0.9 * (fbm(px / 5.0) - 0.5);
  if (s.x > h) { h = s.x; tint = 0.5 + 0.49 * s.y; }

  float v = clamp(h + 128.0, 0.0, 255.99);
  gl_FragColor = vec4(floor(v) / 255.0, fract(v), tint, 1.0);
}`

export const GROUND = COMMON + FINE_NOISE + `
uniform sampler2D relief;

float heightAt(vec2 px) { return unpackHeight(texture2D(relief, px / size)); }

void main() {
  vec2 px = gl_FragCoord.xy / scale;
  vec4 here = texture2D(relief, px / size);
  float h = unpackHeight(here);
  bool stone = here.b > 0.495;
  float e = 1.0 / scale;
  vec3 n = normalize(vec3(heightAt(px - vec2(e, 0)) - heightAt(px + vec2(e, 0)),
                          heightAt(px - vec2(0, e)) - heightAt(px + vec2(0, e)), 2.0 * e));
  vec3 sun = normalize(vec3(-0.62, 0.70, 0.80));
  float lit = dot(n, sun);

  float shade = 0.0;
  for (int i = 1; i <= 26; i++) {
    float s = float(i) * 1.3;
    shade = max(shade, (heightAt(px + normalize(sun.xy) * s) - h - s * 0.80) / (0.8 + s * 0.08));
  }
  shade = clamp(shade, 0.0, 1.0);

  float brush = fbm(px / 9.0) - 0.5, fleck = fbm(px / 2.4) - 0.5, wash = fbm(px / 40.0) - 0.5;
  vec3 c;
  if (stone) {
    float v = lit * (1.0 - 0.8 * shade) + 0.20 * brush + 0.13 * fleck;
    vec3 body = mix(vec3(0.47, 0.50, 0.53), vec3(0.64, 0.60, 0.55), (here.b - 0.5) / 0.49);
    c = mix(vec3(0.16, 0.20, 0.27), body * 0.66, smoothstep(0.05, 0.24, v));
    c = mix(c, body, smoothstep(0.36, 0.50, v));
    c = mix(c, vec3(0.95, 0.90, 0.82), smoothstep(0.76, 0.94, v) * 0.75);
    c *= 1.0 + 0.25 * wash + 0.12 * fleck;
    c *= mix(vec3(0.42, 0.47, 0.50), vec3(1.0), smoothstep(0.6, 3.6, h + 2.0 * brush)); // wet by the water
  } else {
    float t = here.b / 0.48;
    vec3 body = mix(vec3(0.26, 0.32, 0.38), vec3(0.70, 0.60, 0.47), smoothstep(0.25, 0.50, t));
    body = mix(body, vec3(0.96, 0.90, 0.80), smoothstep(0.66, 0.74, t));
    body = mix(body, vec3(0.74, 0.40, 0.27), smoothstep(0.86, 0.90, t));
    c = body * (0.40 + 0.75 * smoothstep(0.05, 0.85, lit + 0.12 * brush));
    c *= 1.0 + 0.18 * wash + 0.16 * fleck;
    c *= mix(vec3(1.0), vec3(0.36, 0.44, 0.52), shade);
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`

export const LIVE = COMMON + LIVE_TOOLS + `
/* Rings from drops, petals and koi: xy = slope of the water, z = height. */
vec3 rings(vec2 px) {
  const float CELL = 230.0;
  vec3 sum = vec3(0.0);
  vec2 i = floor(px / CELL);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 id = i + vec2(x, y);
    vec4 r = rand4(id + 7.0);
    float span = 8.0 + 7.0 * r.z;
    float turn = time / span + r.w;
    float age = fract(turn) * span;
    float reach = age * 36.0;
    if (reach > CELL) continue;
    vec2 v = px - (id + 0.15 + 0.7 * rand4(id + floor(turn) * 13.0).xy) * CELL;
    float d = length(v) + 0.01;
    float x1 = d - reach;
    float fade = 1.0 - reach / CELL;
    float wave = exp(-x1 * x1 / 150.0) * fade * fade * smoothstep(0.0, 0.5, age);
    sum += vec3(v / d * sin(x1 * 0.42), cos(x1 * 0.42)) * wave;
  }
  return sum;
}

/* Water for the text: near-black jade in the dark theme, pale jade in the light one. */
vec3 stillWater(float hush) {
  vec3 dark = mix(vec3(0.006, 0.082, 0.082), vec3(0.014, 0.150, 0.142), hush);
  vec3 pale = mix(vec3(0.755, 0.855, 0.815), vec3(0.880, 0.945, 0.905), hush);
  return mix(dark, pale, day);
}

void main() {
  vec2 px = gl_FragCoord.xy / scale;
  vec2 uv = px / size;
  float h = unpackHeight(texture2D(relief, uv));
  if (h > 1.0) { gl_FragColor = texture2D(painted, uv); return; }

  vec2 p = px / 100.0;
  float side = outside(px);
  vec2 drift = vec2(0.030, -0.045) * time;
  float wander = (fbm(p * 0.55 + 0.02 * time) - 0.5) * smoothstep(0.0, 0.35, side);
  float calm = 1.0 - smoothstep(0.04, 0.80, side + 0.9 * wander);

  vec2 tilt = 0.7 * (vec2(fbm(p * 1.9 + drift), fbm(p * 1.9 + 31.0 - drift.yx)) - 0.5);
  vec3 ring = rings(px);
  tilt += ring.xy * mix(0.55, 0.20, calm);
  float swell = fbm(p * 0.7 + drift * 0.6) - 0.5;
  float hush = clamp(0.5 + 1.3 * swell + 0.45 * tilt.x + 0.30 * tilt.y, 0.0, 1.0);

  // The sky on the surface, drawn out into long, soft strokes.
  vec2 along = vec2(p.x * 0.9 + 0.3 * p.y, p.y * 3.4 - 0.5 * p.x) + tilt * 1.1;
  float sky = 0.65 * noise(along * 1.1 + drift) + 0.35 * noise(along * 2.7 - drift * 1.4);
  vec3 still = stillWater(hush);
  still *= 1.0 + mix(0.55, 0.07, day) * (smoothstep(0.52, 0.72, sky) - 0.4 * smoothstep(0.42, 0.28, sky)) * mix(0.5, 1.0, day);
  if (calm > 0.996) { gl_FragColor = vec4(still, 1.0); return; }

  float depth = -h;
  vec2 seen = px + tilt * min(max(depth, 0.0) * 0.8, 15.0);
  vec3 bed = texture2D(painted, seen / size).rgb;
  float deep = max(0.0, -unpackHeight(texture2D(relief, seen / size)));

  // Faint light on the bed.
  float net = smoothstep(0.17, 0.0, web(p * 2.3 + tilt * 0.5, time * 0.45));
  bed *= mix(0.80, 0.86, day) + net * mix(0.30, 0.34, day);

  vec3 body = mix(mix(vec3(0.040, 0.215, 0.215), vec3(0.008, 0.105, 0.125), smoothstep(0.0, 42.0, deep + 26.0 * swell)),
                  mix(vec3(0.560, 0.745, 0.680), vec3(0.330, 0.590, 0.565), smoothstep(0.0, 42.0, deep + 26.0 * swell)), day);
  vec3 clear = exp(-deep * mix(vec3(0.040, 0.030, 0.034), vec3(0.026, 0.015, 0.020), day));
  vec3 c = bed * clear + body * (1.0 - exp(-deep * mix(0.050, 0.056, day)));
  c = mix(c, still, calm);
  float lively = 1.0 - calm;

  // Koi, tinted by the water above them.
  float dry = 1.0; // less reflection on top of a koi
  bool left = px.x < 0.5 * size.x;
  if (left ? px.x < strip.x : px.x > strip.y) {
    vec2 at = px + tilt * 8.0;
    vec4 f = texture2D(fish, vec2(at.x - (left ? fishAt.y : fishAt.z), at.y) / vec2(fishAt.x, size.y));
    f *= smoothstep(2.0, 9.0, depth) * smoothstep(0.0, 0.35, lively);
    c = c * (1.0 - f.a) + f.rgb * mix(0.96, 1.0, day) * (0.95 + 0.14 * net) + body * f.a * 0.05;
    dry = 1.0 - 0.75 * f.a;
  }

  // Evening sky, warm where it is brightest, and the shine on each ring.
  vec3 glow = mix(mix(vec3(0.33, 0.50, 0.60), vec3(0.98, 0.70, 0.56), smoothstep(0.62, 0.78, sky)), vec3(1.0, 0.99, 0.95), day);
  c = mix(c, glow, smoothstep(0.56, 0.74, sky) * mix(0.26, 0.42, day) * lively * dry);
  c = mix(c, c * 0.72, smoothstep(0.40, 0.26, sky) * 0.35 * lively);
  c += glow * smoothstep(0.22, 0.75, ring.z) * mix(0.42, 0.30, day) * lively * (0.4 + 0.6 * dry);
  c *= 1.0 - 0.28 * smoothstep(0.2, 0.7, -ring.z) * lively;

  // A thin bright line where the water meets a stone.
  c = mix(c, glow, smoothstep(2.0, 0.4, depth) * 0.55);
  gl_FragColor = vec4(mix(texture2D(painted, uv).rgb, c, smoothstep(-1.0, 0.0, depth)), 1.0);
}`
