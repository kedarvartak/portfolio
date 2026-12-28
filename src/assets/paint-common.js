/* Shader pieces shared by all the backgrounds. Lengths are CSS pixels.
   Height 0 is the waterline. */

export const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`

export const COMMON = `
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
export const FINE_NOISE = `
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

/* What every LIVE shader gets, plus quicker noise for painting each frame. */
export const LIVE_TOOLS = `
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
`
