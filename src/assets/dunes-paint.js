/* ==================================================================
   Desert dunes, as three WebGL shaders. background.js runs them.
   ------------------------------------------------------------------
   RELIEF  Dunes: a long slope up on one side, a steep fall on the other.
   GROUND  The same, coloured and lit by a low sun from the left. Warm
           daylight in the light theme, sunset in the dark one.
   LIVE    Painted every frame: sand blowing over the crests. Behind the
           text the sand lies flat, in a single tone.
   ================================================================== */

import { COMMON, FINE_NOISE, LIVE_TOOLS } from './paint-common.js'

export const RELIEF = COMMON + FINE_NOISE + `
/* One train of dunes. x = height from 0 to 1. */
float train(vec2 p, float bend) {
  float t = p.x + bend * (noise(p * vec2(0.30, 0.55)) - 0.5) + 0.35 * bend * (noise(p * vec2(0.8, 1.5) + 5.0) - 0.5);
  float f = fract(t);
  float up = f / 0.74;
  float rise = up * up * (3.0 - 2.0 * up);
  float h = f < 0.74 ? mix(up, rise, 0.6) : 1.0 - smoothstep(0.0, 1.0, (f - 0.74) / 0.26);
  return h * (0.45 + 0.75 * noise(vec2(floor(t) * 3.7, p.y * 1.1)));
}

void main() {
  vec2 px = gl_FragCoord.xy / scale;
  float away = smoothstep(0.04, 0.50, outside(px));
  vec2 wind = mat2(0.52, 0.85, -0.85, 0.52) * px; // x = the way the wind blows, down and to the right
  float h = 42.0 * train(wind / vec2(170.0, 210.0) + 3.0, 1.5);
  h += 3.2 * train(wind / vec2(58.0, 90.0) + 40.0, 1.3);
  h += 10.0 * (fbm(px / 60.0) - 0.5);
  float v = clamp(h * away + 128.0, 0.0, 255.99);
  gl_FragColor = vec4(floor(v) / 255.0, fract(v), 0.0, 1.0);
}`

export const GROUND = COMMON + FINE_NOISE + `
uniform sampler2D relief;
uniform float day;

float heightAt(vec2 px) { return unpackHeight(texture2D(relief, px / size)); }

void main() {
  vec2 px = gl_FragCoord.xy / scale;
  float h = heightAt(px);
  float e = 1.5;
  vec2 slope = vec2(heightAt(px + vec2(e, 0)) - heightAt(px - vec2(e, 0)),
                    heightAt(px + vec2(0, e)) - heightAt(px - vec2(0, e))) / (2.0 * e);

  // Ripples: fine lines across the wind, bending with the slope.
  float ripple = sin((0.55 * px.x - 0.83 * px.y + 30.0 * fbm(px / 60.0) + h * 0.5) * 1.05);
  slope += vec2(0.034, -0.052) * ripple * smoothstep(0.02, 0.20, outside(px));
  vec3 n = normalize(vec3(-slope, 1.0));
  vec3 sun = normalize(vec3(-0.80, 0.60, 0.74));
  float lit = dot(n, sun);

  float shade = 0.0;
  for (int i = 1; i <= 44; i++) {
    float s = float(i) * 2.0;
    shade = max(shade, (heightAt(px + normalize(sun.xy) * s) - h - s * 0.62) / (2.0 + s * 0.09));
  }
  shade = clamp(shade, 0.0, 1.0);

  float brush = fbm(px / 11.0) - 0.5, fleck = fbm(px / 2.2) - 0.5, wash = fbm(px / 80.0) - 0.5;
  float v = lit * (1.0 - 0.78 * shade) + 0.10 * brush + 0.07 * fleck;
  vec3 t0 = mix(vec3(0.250, 0.078, 0.150), vec3(0.690, 0.450, 0.350), day);
  vec3 t1 = mix(vec3(0.470, 0.150, 0.165), vec3(0.850, 0.610, 0.410), day);
  vec3 t2 = mix(vec3(0.790, 0.330, 0.175), vec3(0.955, 0.760, 0.500), day);
  vec3 t3 = mix(vec3(1.000, 0.640, 0.330), vec3(1.000, 0.915, 0.720), day);
  vec3 c = mix(t0, t1, smoothstep(0.08, 0.34, v));
  c = mix(c, t2, smoothstep(0.38, 0.62, v));
  c = mix(c, t3, smoothstep(0.68, 0.92, v));
  c *= 1.0 + 0.14 * wash + 0.09 * fleck;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`

export const LIVE = COMMON + LIVE_TOOLS + `
vec3 flatSand(float hush) {
  vec3 dusk = mix(vec3(0.120, 0.042, 0.092), vec3(0.205, 0.078, 0.118), hush);
  vec3 noon = mix(vec3(0.900, 0.795, 0.625), vec3(0.980, 0.910, 0.775), hush);
  return mix(dusk, noon, day);
}

void main() {
  vec2 px = gl_FragCoord.xy / scale;
  vec2 p = px / 100.0;
  float side = outside(px);
  float wander = (fbm(p * 0.7) - 0.5) * smoothstep(0.0, 0.35, side);
  float calm = 1.0 - smoothstep(0.02, 0.62, side + 0.9 * wander);

  // Broad, faint waves in the sand, and the wind's shadow passing over.
  float warp = fbm(p * 0.6);
  float hush = clamp(0.5 + 0.8 * (warp - 0.5) + 0.10 * sin((p.x + 0.35 * p.y + 2.4 * warp) * 9.0)
                         + 0.8 * (fbm(p * vec2(0.35, 0.8) - vec2(0.05, 0.0) * time) - 0.5), 0.0, 1.0);
  vec3 still = flatSand(hush);

  // Sand on the wind: long streaks from left to right.
  vec2 w = vec2(p.x * 0.75 - time * 0.55, p.y * 5.0 + 0.9 * noise(p * 1.4) + 0.12 * time);
  float gust = smoothstep(0.42, 0.70, fbm(p * 0.7 - vec2(0.16, 0.0) * time));
  float streak = smoothstep(0.56, 0.86, 0.6 * noise(w) + 0.4 * noise(w * vec2(2.3, 2.9) + 7.0)) * gust;
  if (calm > 0.996) { gl_FragColor = vec4(still, 1.0); return; }

  vec3 c = texture2D(painted, px / size).rgb;
  c = mix(c, still, calm);
  float high = smoothstep(4.0, 55.0, unpackHeight(texture2D(relief, px / size)));
  c = mix(c, mix(vec3(1.0, 0.68, 0.45), vec3(1.0, 0.965, 0.88), day), streak * (0.26 + 0.40 * high) * (1.0 - calm));
  gl_FragColor = vec4(c, 1.0);
}`
