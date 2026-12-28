/* ==================================================================
   Fish and seagulls for the ocean, seen from above.
   ------------------------------------------------------------------
   Nothing here keeps state. Every position is worked out from the clock,
   so animals carry on where they were when you change page.
   Shapes are drawn facing right, around the origin, then turned.
   ================================================================== */

const TAU = Math.PI * 2

export const random = (a, b = 0) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/* ---------- Paths -------------------------------------------------- */

/* Travels up or down a strip of the sea, swaying, then starts again
   somewhere else across its width. */
export function lane({ seed, time, width, height, speed, margin, sway, lag = 0, middle = 0.52 }) {
  const length = height + 2 * margin
  const progress = (time * speed) / length + random(seed) * 10
  const lap = Math.floor(progress)
  const along = (progress - lap) * length - margin - lag
  const up = random(seed, 5) > 0.5 ? -1 : 1
  const wave = 210 + 90 * random(seed, 2)
  const bend = along / wave + random(seed, lap) * TAU
  const x = width * (0.5 + middle * (random(seed + 3, lap) - 0.5)) + Math.sin(bend) * sway
  const y = up > 0 ? along : height - along
  return { x, y, angle: Math.atan2(up, (Math.cos(bend) * sway) / wave) }
}

/* ---------- Fish --------------------------------------------------- */

const KINDS = [
  { body: '#ff7a1a', back: '#e2520a', fin: '#ffb04a', bands: '#fffaf0' },
  { body: '#ffd21f', back: '#f0a400', fin: '#fff08a', bands: null },
  { body: '#ff5d7e', back: '#d9325c', fin: '#ffb3c4', bands: null },
  { body: '#fff6ea', back: '#ff6a2b', fin: '#ffffff', bands: '#ff6a2b' },
]
const SMALL = { body: '#ffa63d', back: '#ee6a1c', fin: '#ffd27a', bands: null }

// Half width of the body from nose (0) to tail root (1), as a share of length.
const GIRTH = [
  [0, 0.012], [0.05, 0.062], [0.15, 0.108], [0.3, 0.13], [0.48, 0.112], [0.68, 0.068], [0.86, 0.032], [1, 0.02],
]

function drawFish(ctx, length, kind, beat, shadow) {
  const spine = (s) => ({ x: length * (0.42 - 0.8 * s), y: length * 0.1 * s * s * Math.sin(beat - s * 3.6) })
  const outline = (grow = 1) => {
    const top = GIRTH.map(([s, w]) => ({ x: spine(s).x, y: spine(s).y - w * length * grow }))
    const low = GIRTH.map(([s, w]) => ({ x: spine(s).x, y: spine(s).y + w * length * grow })).reverse()
    smooth(ctx, [...top, ...low])
  }
  const root = spine(1)
  const swing = Math.sin(beat - 4.4) * 0.5

  // Tail: two long lobes that trail behind the body.
  ctx.fillStyle = shadow || kind.fin
  ctx.save()
  ctx.translate(root.x, root.y)
  ctx.rotate(-swing)
  ctx.beginPath()
  ctx.moveTo(length * 0.03, 0)
  ctx.bezierCurveTo(-length * 0.08, -length * 0.04, -length * 0.16, -length * 0.15, -length * 0.3, -length * 0.13)
  ctx.quadraticCurveTo(-length * 0.2, -length * 0.04, -length * 0.17, 0)
  ctx.quadraticCurveTo(-length * 0.2, length * 0.04, -length * 0.3, length * 0.13)
  ctx.bezierCurveTo(-length * 0.16, length * 0.15, -length * 0.08, length * 0.04, length * 0.03, 0)
  ctx.fill()
  ctx.restore()

  // Side fins, sculling.
  const scull = 0.16 * Math.sin(beat * 0.5)
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(length * 0.18, side * length * 0.09)
    ctx.rotate(side * (0.25 + scull))
    ctx.beginPath()
    ctx.moveTo(length * 0.05, 0)
    ctx.quadraticCurveTo(-length * 0.02, side * length * 0.17, -length * 0.15, side * length * 0.17)
    ctx.quadraticCurveTo(-length * 0.09, side * length * 0.06, -length * 0.07, 0)
    ctx.fill()
    ctx.restore()
  }

  outline()
  ctx.fillStyle = shadow || kind.body
  ctx.fill()
  if (shadow) return

  ctx.save()
  ctx.clip()
  if (kind.bands) {
    ctx.strokeStyle = kind.bands
    ctx.lineWidth = length * 0.075
    for (const s of [0.2, 0.47, 0.76]) {
      const { x, y } = spine(s)
      ctx.beginPath()
      ctx.moveTo(x + length * 0.02, y - length * 0.2)
      ctx.quadraticCurveTo(x - length * 0.03, y, x + length * 0.02, y + length * 0.2)
      ctx.stroke()
    }
  }
  // One flat step of shade along the lower side, as on a painted cel.
  ctx.globalAlpha = 0.45
  ctx.fillStyle = kind.back
  ctx.beginPath()
  GIRTH.forEach(([s, w], i) => ctx[i ? 'lineTo' : 'moveTo'](spine(s).x, spine(s).y + w * length * 0.3))
  ctx.lineTo(root.x, root.y + length * 0.3)
  ctx.lineTo(length * 0.45, length * 0.3)
  ctx.fill()
  // Sun along the other side, then a few scales catching it.
  ctx.strokeStyle = '#ffffff'
  ctx.lineCap = 'round'
  ctx.lineWidth = length * 0.035
  ctx.beginPath()
  GIRTH.slice(1, 6).forEach(([s, w], i) => ctx[i ? 'lineTo' : 'moveTo'](spine(s).x, spine(s).y - w * length * 0.55))
  ctx.stroke()
  if (length > 40) {
    ctx.globalAlpha = 0.3
    ctx.strokeStyle = kind.back
    ctx.lineWidth = length * 0.012
    for (let i = 0; i < 18; i++) {
      const s = 0.24 + 0.58 * ((i % 9) / 9)
      const { x, y } = spine(s)
      ctx.beginPath()
      ctx.arc(x, y + (i < 9 ? -1 : 1) * length * 0.045 * (1.2 - s), length * 0.022, 1.9, 4.4)
      ctx.stroke()
    }
  }
  ctx.restore()

  // Back fin and eyes.
  ctx.strokeStyle = kind.back
  ctx.lineCap = 'round'
  ctx.lineWidth = length * 0.03
  ctx.beginPath()
  ;[0.3, 0.42, 0.54, 0.66].forEach((s, i) => ctx[i ? 'lineTo' : 'moveTo'](spine(s).x, spine(s).y))
  ctx.stroke()
  if (length > 30) {
    ctx.fillStyle = '#14233f'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(length * 0.325, side * length * 0.072, length * 0.017, 0, TAU)
      ctx.fill()
    }
  }
}

/* Fish for one side of the page. Everything is in CSS pixels. */
export function paintFish(ctx, { side, width, height, time }) {
  const size = Math.min(1, 0.62 + width / 700)
  const animals = []

  const big = Math.min(6, Math.max(3, Math.round(width / 85)))
  for (let i = 0; i < big; i++) {
    const seed = side * 50 + i + 1
    const length = (52 + 26 * random(seed, 8)) * size
    const speed = 26 + 20 * random(seed, 9)
    animals.push({
      length,
      kind: KINDS[(i + side) % KINDS.length],
      beat: time * (3.2 + speed * 0.05) + seed,
      ...lane({ seed, time, width, height, speed, margin: 130, sway: Math.min(38, width * 0.16) }),
    })
  }

  // A school: one path, with followers behind and beside the leader.
  const spread = Math.min(52, width * 0.2)
  for (let i = 0; i < 13; i++) {
    const at = lane({
      seed: side * 50 + 31, time, width, height, speed: 58, margin: 260,
      sway: Math.min(46, width * 0.2), lag: i * 13 + 34 * random(i, 3),
    })
    at.x += (random(i, 1) - 0.5) * 2 * spread + 4 * Math.sin(time * 1.3 + i)
    animals.push({ length: (20 + 7 * random(i, 2)) * size, kind: SMALL, beat: time * 9 + i * 1.7, ...at })
  }

  for (const pass of ['shadow', 'body']) {
    for (const a of animals) {
      const drop = pass === 'shadow' ? a.length * 0.24 + 5 : 0
      ctx.save()
      ctx.translate(a.x + drop * 0.7, a.y + drop)
      ctx.rotate(a.angle)
      drawFish(ctx, a.length, a.kind, a.beat, pass === 'shadow' ? 'rgba(4, 40, 120, 0.32)' : null)
      ctx.restore()
    }
  }
}

/* ---------- Seagulls ----------------------------------------------- */

/* `lift` runs from -1 to 1: a raised or lowered wing looks shorter from above. */
function drawGull(ctx, span, lift, shadow) {
  const half = (span / 2) * (1 - 0.34 * Math.abs(lift))
  const u = span / 100
  const sweep = 5 * u * lift

  for (const side of [-1, 1]) {
    const wing = (fill, path) => {
      ctx.beginPath()
      path()
      ctx.closePath()
      ctx.fillStyle = shadow || fill
      ctx.fill()
    }
    const y = (share) => side * half * share

    // White underlay, which shows as the trailing edge.
    wing('#ffffff', () => {
      ctx.moveTo(9 * u, y(0.04))
      ctx.quadraticCurveTo(17 * u + sweep, y(0.28), 13 * u + sweep, y(0.48))
      ctx.quadraticCurveTo(7 * u, y(0.78), -10 * u - sweep, y(1))
      ctx.quadraticCurveTo(-6 * u, y(0.72), -3 * u, y(0.5))
      ctx.quadraticCurveTo(-7 * u, y(0.26), -8 * u, y(0.04))
    })
    if (shadow) continue
    wing(side < 0 ? '#c3d4e8' : '#a5bbd8', () => {
      ctx.moveTo(8 * u, y(0.06))
      ctx.quadraticCurveTo(15.5 * u + sweep, y(0.28), 12 * u + sweep, y(0.48))
      ctx.quadraticCurveTo(7 * u, y(0.7), -2 * u - sweep * 0.6, y(0.86))
      ctx.quadraticCurveTo(-1 * u, y(0.66), 1 * u, y(0.48))
      ctx.quadraticCurveTo(-3 * u, y(0.26), -4 * u, y(0.06))
    })
    wing('#27344f', () => {
      ctx.moveTo(3.4 * u - sweep * 0.3, y(0.78))
      ctx.quadraticCurveTo(-2 * u - sweep * 0.7, y(0.91), -10 * u - sweep, y(1))
      ctx.quadraticCurveTo(-7 * u - sweep * 0.5, y(0.88), -4.6 * u, y(0.77))
    })
  }

  // Tail, body, head, beak.
  ctx.fillStyle = shadow || '#ffffff'
  ctx.beginPath()
  ctx.moveTo(-10 * u, 0)
  ctx.lineTo(-25 * u, -6.5 * u)
  ctx.quadraticCurveTo(-27.5 * u, 0, -25 * u, 6.5 * u)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(0, 0, 18 * u, 5.6 * u, 0, 0, TAU)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(17 * u, 0, 4.7 * u, 0, TAU)
  ctx.fill()
  if (shadow) return
  ctx.fillStyle = '#d5e2f2'
  ctx.beginPath()
  ctx.ellipse(-2 * u, 2.7 * u, 14 * u, 2.3 * u, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#ffb21f'
  ctx.beginPath()
  ctx.moveTo(21 * u, -1.9 * u)
  ctx.quadraticCurveTo(27 * u, -1 * u, 28.5 * u, 0.3 * u)
  ctx.quadraticCurveTo(26 * u, 1.8 * u, 21 * u, 1.9 * u)
  ctx.fill()
  ctx.fillStyle = '#1d2740'
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(18.6 * u, side * 2.9 * u, 0.85 * u, 0, TAU)
    ctx.fill()
  }
}

/* Gulls for one side, in CSS pixels. Their shadows fall on the water. */
export function paintGulls(ctx, { side, width, height, time }) {
  const size = Math.min(1, 0.6 + width / 650)
  const count = width > 380 ? 3 : 2
  const gulls = []
  for (let i = 0; i < count; i++) {
    const seed = side * 70 + i * 9 + 4
    const at = lane({ seed, time, width, height, speed: 74 + 26 * random(seed, 9), margin: 280, sway: Math.min(60, width * 0.16), middle: 0.3 })
    // A few wingbeats, then a glide.
    const flapping = Math.max(0, Math.min(1, Math.sin(time * 0.75 + seed) * 2.2 + 0.7))
    const lift = Math.sin(time * 7.5 + seed) * flapping + 0.12 * Math.sin(time * 0.9 + seed)
    gulls.push({ ...at, lift, span: (92 + 22 * random(seed, 7)) * size })
  }
  for (const pass of ['shadow', 'body']) {
    for (const g of gulls) {
      const shadow = pass === 'shadow'
      ctx.save()
      if (shadow) ctx.globalAlpha = 0.2
      ctx.translate(g.x + (shadow ? g.span * 0.42 : 0), g.y + (shadow ? g.span * 0.62 : 0))
      ctx.rotate(g.angle)
      drawGull(ctx, g.span * (shadow ? 0.82 : 1), g.lift, shadow ? 'rgb(6, 50, 130)' : null)
      ctx.restore()
    }
  }
}

/* ---------- Helpers ------------------------------------------------ */

/* A closed curve through the midpoints of the given points. */
export function smooth(ctx, points) {
  const mid = (a, b) => [(a.x + b.x) / 2, (a.y + b.y) / 2]
  ctx.beginPath()
  ctx.moveTo(...mid(points.at(-1), points[0]))
  points.forEach((p, i) => ctx.quadraticCurveTo(p.x, p.y, ...mid(p, points[(i + 1) % points.length])))
  ctx.closePath()
}
