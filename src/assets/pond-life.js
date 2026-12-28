/* ==================================================================
   Koi and cherry petals for the pond, seen from above.
   ------------------------------------------------------------------
   As in sea-life.js, nothing keeps state: every position is worked out
   from the clock. Shapes are drawn facing right, around the origin.
   ================================================================== */

import { lane, random, smooth } from './sea-life.js'

const TAU = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t
const clamp = (n) => Math.max(0, Math.min(1, n))

/* ---------- Koi ---------------------------------------------------- */

/* Patches are [where along the body, how far across, length, width, colour]. */
const RED = '#e8361c'
const INK = '#1c1f2b'
const KINDS = [
  { // white with red
    body: '#fff8ee', edge: '#d9c9bd', fin: '#fff6ec',
    patches: [[0.13, 0.1, 0.09, 0.09, RED], [0.36, -0.25, 0.13, 0.11, RED], [0.62, 0.2, 0.1, 0.09, RED], [0.84, 0, 0.05, 0.07, RED]],
  },
  { // orange and gold
    body: '#ff9a2e', edge: '#d9600f', fin: '#ffd08a',
    patches: [[0.4, 0, 0.3, 0.035, '#ffc45c'], [0.1, 0, 0.07, 0.06, '#ffb347']],
  },
  { // red, white and black
    body: '#fff4e8', edge: '#cdbdb4', fin: '#efe6e4',
    patches: [
      [0.2, 0.3, 0.12, 0.1, RED], [0.5, -0.2, 0.16, 0.12, RED], [0.77, 0.2, 0.08, 0.08, RED],
      [0.32, 0.8, 0.07, 0.05, INK], [0.43, -0.9, 0.06, 0.05, INK], [0.66, 0.5, 0.07, 0.04, INK], [0.08, -0.6, 0.04, 0.03, INK],
    ],
  },
  { // white with one red spot
    body: '#ffffff', edge: '#ccd3dc', fin: '#ffffff',
    patches: [[0.13, 0, 0.058, 0.06, RED]],
  },
  { // slate blue over orange
    body: '#8ea6bd', edge: '#e2672a', fin: '#f2a36d',
    patches: [[0.44, 0, 0.34, 0.06, '#5f7a97'], [0.1, 0, 0.08, 0.05, '#c3d1dd']],
  },
]

// Half width of the body from nose (0) to tail root (1), as a share of length.
const GIRTH = [
  [0, 0.022], [0.04, 0.05], [0.12, 0.082], [0.24, 0.104], [0.38, 0.108], [0.54, 0.092], [0.7, 0.064], [0.86, 0.036], [1, 0.024],
]
const girth = (s) => {
  const i = Math.max(1, GIRTH.findIndex(([at]) => at >= s))
  const [[a, x], [b, y]] = [GIRTH[i - 1], GIRTH[i]]
  return mix(x, y, (s - a) / (b - a))
}

function drawKoi(ctx, length, kind, beat, shadow) {
  // The body bends in a slow wave that grows towards the tail.
  const spine = (s) => ({ x: length * (0.44 - 0.76 * s), y: length * 0.085 * (0.15 + s * s) * Math.sin(beat - s * 3.3) })
  const turn = (s) => {
    const a = spine(Math.max(0, s - 0.04))
    const b = spine(Math.min(1, s + 0.04))
    return Math.atan2(a.y - b.y, a.x - b.x)
  }
  const at = (s, paint) => {
    const { x, y } = spine(s)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn(s))
    paint()
    ctx.restore()
  }
  const L = length

  /* A fin: a soft veil with rays in it. */
  const fin = (path, rays) => {
    ctx.beginPath()
    path()
    ctx.closePath()
    ctx.globalAlpha = shadow ? 1 : 0.72
    ctx.fillStyle = shadow || kind.fin
    ctx.fill()
    if (shadow) return
    ctx.globalAlpha = 0.4
    ctx.strokeStyle = kind.edge
    ctx.lineWidth = Math.max(0.5, L * 0.006)
    ctx.beginPath()
    for (const [x, y, cx, cy, tx, ty] of rays) {
      ctx.moveTo(x * L, y * L)
      ctx.quadraticCurveTo(cx * L, cy * L, tx * L, ty * L)
    }
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  // Tail: a long forked veil, trailing behind the beat of the body.
  at(1, () => {
    const lag = 0.09 * L * Math.sin(beat - 4.6)
    const tip = 0.06 * L * Math.sin(beat - 5.4)
    fin(() => {
      ctx.moveTo(L * 0.03, -L * 0.02)
      ctx.bezierCurveTo(-L * 0.08, -L * 0.05, -L * 0.18, -L * 0.13 + lag, -L * 0.32, -L * 0.12 + lag + tip)
      ctx.quadraticCurveTo(-L * 0.23, -L * 0.03 + lag, -L * 0.17, lag * 0.8)
      ctx.quadraticCurveTo(-L * 0.23, L * 0.04 + lag, -L * 0.3, L * 0.12 + lag + tip)
      ctx.bezierCurveTo(-L * 0.17, L * 0.12 + lag, -L * 0.08, L * 0.05, L * 0.03, L * 0.02)
    }, [-0.085, -0.045, 0.045, 0.085].map((y) => [-0.02, y * 0.15, -0.12, y * 0.8 + (lag / L) * 0.6, -0.25, y + lag / L + (tip / L) * 0.6]))
  })

  // Pectoral fins fan open and shut; the smaller pair behind them follows.
  const scull = 0.2 * Math.sin(beat * 0.45)
  for (const side of [-1, 1]) {
    for (const [s, size, sweep] of [[0.22, 1, 0.1 + scull], [0.55, 0.52, 0.3 - scull * 0.5]]) {
      at(s, () => {
        ctx.translate(0, side * girth(s) * L * 0.8)
        ctx.rotate(side * sweep)
        const k = size
        fin(() => {
          ctx.moveTo(L * 0.035 * k, 0)
          ctx.bezierCurveTo(L * 0.03 * k, side * L * 0.09 * k, -L * 0.03 * k, side * L * 0.17 * k, -L * 0.1 * k, side * L * 0.18 * k)
          ctx.bezierCurveTo(-L * 0.15 * k, side * L * 0.15 * k, -L * 0.1 * k, side * L * 0.05 * k, -L * 0.05 * k, 0)
        }, [[0.02, 0.15], [-0.05, 0.165], [-0.1, 0.13]].map(([x, y]) => [0, 0, x * 0.3 * k, side * y * 0.6 * k, (x - 0.02) * k, side * y * 0.92 * k]))
      })
    }
  }

  const edge = (grow, side) => GIRTH.map(([s, w]) => ({ x: spine(s).x, y: spine(s).y + side * w * L * grow }))
  const outline = (grow = 1) => smooth(ctx, [...edge(grow, -1), ...edge(grow, 1).reverse()])
  outline()
  ctx.fillStyle = shadow || kind.edge
  ctx.fill()
  if (shadow) return

  ctx.save()
  ctx.clip()
  // Rounded by layers of tone, from the flanks up to the back.
  ctx.fillStyle = kind.body
  for (const [grow, alpha] of [[0.94, 0.35], [0.84, 0.5], [0.72, 0.8]]) {
    ctx.globalAlpha = alpha
    outline(grow)
    ctx.fill()
  }
  ctx.globalAlpha = 0.94
  for (const [s, across, long, broad, colour] of kind.patches) {
    at(s, () => {
      ctx.fillStyle = colour
      const points = []
      for (let i = 0; i < 9; i++) {
        const t = (i / 9) * TAU
        const r = 0.78 + 0.44 * random(i, s * 90)
        points.push({ x: Math.cos(t) * long * L * r, y: across * girth(s) * L + Math.sin(t) * broad * L * r })
      }
      smooth(ctx, points)
      ctx.fill()
    })
  }

  // Scales, in rows across the back.
  if (L > 60) {
    ctx.globalAlpha = 0.2
    ctx.strokeStyle = '#5a2a1c'
    ctx.lineWidth = L * 0.006
    ctx.beginPath()
    for (let row = 0; row < 15; row++) {
      const s = 0.25 + row * 0.044
      const { x, y } = spine(s)
      const wide = girth(s) * L * 0.8
      for (let n = -2; n <= 2; n++) {
        const oy = y + ((n + (row % 2) * 0.5) / 2.4) * wide
        const r = L * 0.02 * (1.25 - 0.6 * s)
        ctx.moveTo(x + r * Math.cos(1.9), oy + r * Math.sin(1.9))
        ctx.arc(x, oy, r, 1.9, TAU - 1.9)
      }
    }
    ctx.stroke()
  }

  // Shade along the lower flank, light along the upper one.
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const stripe = (side, grow, from, to, colour, alpha, thick) => {
    ctx.globalAlpha = alpha
    ctx.strokeStyle = colour
    ctx.lineWidth = L * thick
    ctx.beginPath()
    edge(grow, side).slice(from, to).forEach(({ x, y }, i) => ctx[i ? 'lineTo' : 'moveTo'](x, y))
    ctx.stroke()
  }
  stripe(1, 0.95, 0, 9, '#3c2440', 0.16, 0.05)
  stripe(1, 1, 0, 9, '#3c2440', 0.2, 0.025)
  stripe(-1, 0.5, 2, 7, '#ffffff', 0.4, 0.022)
  ctx.restore()

  // Back fin, gill line, eyes and barbels.
  ctx.lineCap = 'round'
  ctx.globalAlpha = 0.75
  ctx.strokeStyle = kind.fin
  ctx.lineWidth = L * 0.018
  ctx.beginPath()
  ;[0.36, 0.45, 0.54, 0.63].forEach((s, i) => ctx[i ? 'lineTo' : 'moveTo'](spine(s).x, spine(s).y))
  ctx.stroke()
  ctx.globalAlpha = 1
  at(0.05, () => {
    ctx.strokeStyle = kind.body
    ctx.lineWidth = Math.max(0.6, L * 0.007)
    ctx.beginPath()
    for (const side of [-1, 1]) {
      ctx.moveTo(L * 0.025, side * L * 0.03)
      ctx.quadraticCurveTo(L * 0.05, side * L * 0.045, L * 0.045, side * L * 0.07)
    }
    ctx.stroke()
    ctx.fillStyle = '#12141f'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(-L * 0.03, side * L * 0.054, L * 0.0125, 0, TAU)
      ctx.fill()
    }
  })
}

/* Koi for one side of the page. Everything is in CSS pixels. */
export function paintKoi(ctx, { side, width, height, time, day }) {
  const size = Math.min(1.1, 0.58 + width / 560)
  const count = Math.min(9, Math.max(4, Math.round(width / 40)))
  const koi = []
  for (let i = 0; i < count; i++) {
    const seed = side * 40 + i * 3 + 2
    const speed = 13 + 13 * random(seed, 9)
    koi.push({
      length: (98 + 50 * random(seed, 8)) * size,
      kind: KINDS[(i * 2 + side) % KINDS.length],
      beat: time * (1.7 + speed * 0.05) + seed * 2,
      ...lane({ seed, time, width, height, speed, margin: 150, sway: Math.min(44, width * 0.17), middle: 0.7 }),
    })
  }
  const dark = day ? 'rgba(6, 60, 60, 0.26)' : 'rgba(0, 8, 14, 0.42)'
  for (const { length, kind, beat, x, y, angle } of koi) {
    for (const shadow of [dark, null]) {
      ctx.save()
      ctx.translate(x + (shadow ? length * 0.09 : 0), y + (shadow ? length * 0.13 : 0))
      ctx.rotate(angle)
      drawKoi(ctx, length, kind, beat, shadow)
      ctx.restore()
    }
  }
}

/* ---------- Petals ------------------------------------------------- */

const PINKS = [['#ffd9e4', '#f7a3bd'], ['#ffeaf0', '#f9bccd'], ['#ffc6d6', '#ef8dac']]

function drawPetal(ctx, r, [pale, deep], shadow) {
  ctx.beginPath()
  ctx.moveTo(-r, 0)
  ctx.bezierCurveTo(-r * 0.6, -r * 0.85, r * 0.55, -r * 0.95, r, -r * 0.22)
  ctx.lineTo(r * 0.74, 0) // the notch
  ctx.lineTo(r, r * 0.22)
  ctx.bezierCurveTo(r * 0.55, r * 0.95, -r * 0.6, r * 0.85, -r, 0)
  ctx.closePath()
  ctx.fillStyle = shadow || pale
  ctx.fill()
  if (shadow) return
  ctx.save()
  ctx.clip()
  ctx.fillStyle = deep
  ctx.globalAlpha *= 0.55
  ctx.beginPath()
  ctx.ellipse(-r * 0.85, r * 0.1, r * 0.95, r * 0.5, 0, 0, TAU)
  ctx.fill()
  ctx.restore()
}

/* Each petal flutters down, floats for a while, then sinks from sight. */
export function paintPetals(ctx, { side, width, height, time, day }) {
  const count = Math.min(46, Math.round((width * height) / 9000) + 6)
  const petals = []
  for (let i = 0; i < count; i++) {
    const seed = side * 300 + i + 1
    const life = 45 + 35 * random(seed, 1)
    const turn = time / life + random(seed, 2)
    const lap = Math.floor(turn) % 997
    const age = (turn - lap - Math.floor(turn / 997) * 997) * life
    const air = 1 - clamp(age / 6) // 1 high up, 0 on the water
    // Gathered towards the edge of the window.
    const across = (width + 30) * random(seed, lap + 3) ** 1.35
    petals.push({
      x: (side ? width - across : across) + 26 * air * Math.sin(age * 1.9 + seed) + 7 * Math.sin(time * 0.21 + seed),
      y: (height + 60) * random(seed, lap + 4) - 40 + age * 1.6 - 90 * air,
      angle: random(seed, 5) * TAU + time * 0.05 * (random(seed, 6) - 0.5) * 4 + air * Math.sin(age * 2.3) * 1.6,
      r: 4.6 + 3.4 * random(seed, 7),
      squash: 1 - 0.65 * air * Math.abs(Math.sin(age * 2.7 + seed)),
      colours: PINKS[i % PINKS.length],
      fade: clamp(age) * clamp((life - age) / 5),
      air,
    })
  }
  for (const shadow of [day ? 'rgb(10, 70, 66)' : 'rgb(0, 10, 16)', null]) {
    for (const p of petals) {
      const drop = shadow ? 2 + 60 * p.air : 0
      ctx.save()
      ctx.globalAlpha = p.fade * (shadow ? 0.34 * (1 - 0.6 * p.air) : 0.96)
      ctx.translate(p.x + drop * 0.6, p.y + drop)
      ctx.rotate(p.angle)
      ctx.scale(1, p.squash)
      drawPetal(ctx, p.r * (1 + 0.45 * p.air), p.colours, shadow)
      ctx.restore()
    }
  }
}
