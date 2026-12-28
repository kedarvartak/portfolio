/* ==================================================================
   A camel caravan for the dunes, from above.
   ------------------------------------------------------------------
   As in sea-life.js, nothing keeps state: every position is worked out
   from the clock.
   ================================================================== */

import { lane } from './sea-life.js'

const TAU = Math.PI * 2

/* ---------- Caravan ------------------------------------------------ */

const BLANKETS = ['#c8322b', '#1f7a8c', '#e0a020', '#7a3b8f', '#d8572a']
// Which way shadows fall, matching the sun in dunes-paint.js.
const SHADOW = { x: 0.8, y: 0.6 }

/* A camel from the side, facing right, standing on y = 0 with y going up.
   Only ever seen as its shadow. One unit is the length of its body. */
function silhouette(ctx, step, rider) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 0.065
  ;[-0.3, -0.22, 0.22, 0.3].forEach((x, i) => {
    const swing = 0.11 * Math.sin(step + (i % 2) * Math.PI + (i > 1 ? 0.9 : 0))
    ctx.beginPath()
    ctx.moveTo(x, 0.62)
    ctx.lineTo(x + swing * 0.3, 0.3)
    ctx.lineTo(x + swing, 0)
    ctx.stroke()
  })
  ctx.beginPath()
  ctx.ellipse(0, 0.68, 0.4, 0.17, 0, 0, TAU)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(-0.02, 0.86, 0.17, 0.16, 0, 0, TAU)
  ctx.fill()
  ctx.lineWidth = 0.1
  ctx.beginPath()
  ctx.moveTo(0.34, 0.7)
  ctx.quadraticCurveTo(0.52, 0.62, 0.56, 1.02)
  ctx.lineTo(0.7, 0.99)
  ctx.stroke()
  if (!rider) return
  ctx.beginPath()
  ctx.ellipse(-0.02, 1.13, 0.1, 0.2, 0, 0, TAU)
  ctx.ellipse(0, 1.4, 0.075, 0.08, 0, 0, TAU)
  ctx.fill()
}

/* The camel itself, from straight above, facing right. */
function drawCamel(ctx, step, blanket, rider) {
  const sway = 0.03 * Math.sin(step)
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#8a5a2e'
  ctx.lineWidth = 0.08
  ctx.beginPath()
  ;[[-0.28, -1], [-0.28, 1], [0.27, 1], [0.27, -1]].forEach(([x, side], i) => {
    const swing = 0.1 * Math.sin(step + (i % 2) * Math.PI)
    ctx.moveTo(x, side * 0.1)
    ctx.lineTo(x + swing, side * 0.16)
  })
  ctx.stroke()
  ctx.strokeStyle = '#b98246'
  ctx.lineWidth = 0.12
  ctx.beginPath()
  ctx.moveTo(0.3, 0)
  ctx.quadraticCurveTo(0.5, sway, 0.62, sway * 2)
  ctx.stroke()
  const oval = (x, y, rx, ry, fill) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
    ctx.fill()
  }
  oval(0.7, sway * 2.2, 0.11, 0.062, '#cf9a5a')
  oval(0, 0, 0.41, 0.185, '#a8733a')
  oval(0, -0.03, 0.38, 0.14, '#cf9a5a')
  ctx.fillStyle = blanket
  ctx.fillRect(-0.18, -0.2, 0.34, 0.4)
  ctx.fillStyle = 'rgba(255, 240, 205, 0.85)'
  ctx.fillRect(-0.16, -0.2, 0.035, 0.4)
  ctx.fillRect(0.105, -0.2, 0.035, 0.4)
  oval(-0.02, -0.02, 0.13, 0.11, '#dcae70')
  if (rider) {
    oval(-0.03, 0, 0.1, 0.16, '#2f5d7c')
    oval(0.03, -0.01, 0.062, 0.058, '#f6efdf')
  }
}

/* One caravan for each side of the page, in CSS pixels. */
export function paintCaravan(ctx, { side, width, height, time, day }) {
  const length = 29 + Math.min(15, width / 20)
  const count = side ? 4 : 6
  const path = { seed: side * 30 + 8, time, width, height, speed: 11, margin: 330, sway: Math.min(44, width * 0.16), middle: 0.16 }
  const place = (lag) => {
    const at = lane({ ...path, lag })
    return { ...at, x: at.x - (side ? 0 : 12) }
  }

  // Footprints, filling in with sand.
  ctx.fillStyle = day ? '#8a5430' : '#2c0c22'
  for (let i = 0; i < 90; i++) {
    // Pinned to the ground, not to the camels.
    const lag = i * 7 + ((time * path.speed) % 7)
    const { x, y, angle } = place(lag)
    const foot = (Math.floor((time * path.speed) / 7) - i) % 2 ? 1 : -1
    ctx.globalAlpha = 0.34 * (1 - i / 90)
    ctx.beginPath()
    ctx.ellipse(x - Math.sin(angle) * foot * 3.4, y + Math.cos(angle) * foot * 3.4, 1.7, 1.3, angle, 0, TAU)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  const camels = Array.from({ length: count }, (_, i) => ({
    ...place(i * length * 1.75), step: time * 2.1 + i * 1.7, rider: i % 3 !== 1, blanket: BLANKETS[(i + side * 2) % BLANKETS.length],
  }))
  for (const { x, y, angle, step, rider } of camels) {
    ctx.save()
    ctx.translate(x, y)
    // Lay the side view down on the sand: its length along the way the camel
    // walks, its height along the way shadows fall.
    ctx.transform(Math.cos(angle) * length, Math.sin(angle) * length, SHADOW.x * length * 1.55, SHADOW.y * length * 1.55, 0, 0)
    ctx.fillStyle = ctx.strokeStyle = day ? 'rgb(112, 58, 48)' : 'rgb(38, 10, 36)'
    ctx.globalAlpha = 0.72
    silhouette(ctx, step, rider)
    ctx.restore()
  }
  for (const { x, y, angle, step, rider, blanket } of camels) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(length, length)
    drawCamel(ctx, step, blanket, rider)
    ctx.restore()
  }
}
