/* ==================================================================
   A painted sea behind the page, seen from above, with fish under the
   surface and seagulls over it.
   ------------------------------------------------------------------
   This file runs it: sizes, theme, timing. The shaders that paint
   the sea are in ocean-paint.js, the animals in sea-life.js.

   The rocks and sea bed are painted once and kept. Each frame
   only paints the water over them, then the gulls on a canvas above.
   The clock is the time of day, so everything carries on where it was
   when you change page.
   ================================================================== */

import { GROUND, RELIEF, VERTEX, WATER } from './ocean-paint.js'
import { paintFish, paintGulls } from './sea-life.js'

const FRAME_MS = 1000 / 30
const MAX_SCALE = 1.5 // canvas pixels per CSS pixel, at most
const MIN_SCALE = 0.6
const GAP = 24 // empty pixels between the two sides in the fish texture
const UNDER = 40 // how far fish and gulls may stray towards the text

// Texture units
const FISH = 0
const GRAIN = 1
const HEIGHTS = 2
const PAINTED = 3

const shell = document.querySelector('.split-shell')
const wide = window.matchMedia('(min-width: 1025px)')
const still = window.matchMedia('(prefers-reduced-motion: reduce)')

if (shell) start()

function start() {
  const water = layer()
  const sky = layer()
  const gl = water.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' })
  const relief = gl && build(gl, RELIEF)
  const ground = gl && build(gl, GROUND)
  const sea = gl && build(gl, WATER)
  if (!relief || !ground || !sea) return
  const gulls = sky.getContext('2d')
  const fishCanvas = document.createElement('canvas')
  const fish = fishCanvas.getContext('2d')
  shell.prepend(water, sky)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  texture(gl, GRAIN, gl.REPEAT, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, randomPixels(256 * 256))
  const heights = target(gl, HEIGHTS, gl.NEAREST) // packed numbers, so never blend them
  const painted = target(gl, PAINTED, gl.LINEAR)
  texture(gl, FISH, gl.CLAMP_TO_EDGE, gl.LINEAR)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)

  const page = shell.querySelector('.split-container')
  const isDay = () => (document.documentElement.dataset.theme === 'light' ? 1 : 0)
  let kept = ''
  let scale = Math.min(window.devicePixelRatio || 1, MAX_SCALE)
  let last = 0
  let frames = 0
  let costs = []
  let tooSlow = false
  let request = 0

  const isStill = () => still.matches || tooSlow

  /* Paint the rocks and sea bed, unless what we have still fits. */
  function paintGround(common) {
    const key = [common.size, common.text, scale].join()
    if (key === kept) return
    kept = key
    paint(gl, relief, common, heights, water)
    paint(gl, ground, common, painted, water)
  }

  function draw() {
    const width = shell.clientWidth
    const height = shell.clientHeight
    const time = Date.now() / 1000
    const box = page.getBoundingClientRect()
    const { left, right } = box
    const inset = parseFloat(getComputedStyle(page).paddingLeft)
    const margin = left + UNDER

    // Open water on each side. `offset` is where its 0 sits in the fish texture.
    const sides = [
      { side: 0, x: 0, from: 0, to: margin, offset: 0 },
      { side: 1, x: right, from: -UNDER, to: left, offset: margin + GAP + UNDER },
    ]

    resize(water, width * scale, height * scale)
    resize(sky, width * scale, height * scale)
    resize(fishCanvas, (margin * 2 + GAP) * scale, height * scale)
    const common = {
      grain: GRAIN, relief: HEIGHTS, size: [width, height], scale,
      text: [(left + right) / 2, (right - left) / 2 - inset],
    }
    paintGround(common)

    fish.setTransform(1, 0, 0, 1, 0, 0)
    fish.clearRect(0, 0, fishCanvas.width, fishCanvas.height)
    gulls.setTransform(1, 0, 0, 1, 0, 0)
    gulls.clearRect(0, 0, sky.width, sky.height)
    for (const { side, x, from, to, offset } of sides) {
      const scene = { side, width: left, height, time }
      inside(fish, offset, from, to, height, scale, () => paintFish(fish, scene))
      inside(gulls, x, side ? -UNDER : 0, side ? left : margin, height, scale, () => {
        paintGulls(gulls, scene)
        // Fade out towards the text.
        const fade = gulls.createLinearGradient(side ? 0 : left, 0, side ? -UNDER : margin, 0)
        fade.addColorStop(0, 'transparent')
        fade.addColorStop(1, '#000')
        gulls.globalCompositeOperation = 'destination-out'
        gulls.fillStyle = fade
        gulls.fillRect(side ? -UNDER : left, 0, UNDER, height)
      })
    }

    gl.activeTexture(gl.TEXTURE0 + FISH)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fishCanvas)
    paint(gl, sea, {
      ...common, painted: PAINTED, fish: FISH, day: isDay(), time: time % 3600,
      fishAt: [fishCanvas.width / scale, 0, right - sides[1].offset],
      strip: [margin, right - UNDER],
    }, null, water)
  }

  function frame(now) {
    request = requestAnimationFrame(frame)
    const elapsed = now - last
    if (elapsed < FRAME_MS - 4) return
    last = now

    // Now and then, time a frame through to the finished pixels. If even the
    // best of six is slow, draw fewer pixels; if that isn't enough, hold still.
    // The gap between frames can't tell us this: browsers throttle that themselves.
    if (++frames % 10 !== 5) return draw()
    const began = performance.now()
    draw()
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    costs.push(performance.now() - began)
    if (costs.length < 6) return
    const best = Math.min(...costs)
    costs = []
    if (best < FRAME_MS * 0.8) return
    if (scale > MIN_SCALE) scale = Math.max(MIN_SCALE, scale * 0.75)
    else if (best > FRAME_MS * 1.5) {
      tooSlow = true
      update()
    }
  }

  function update() {
    cancelAnimationFrame(request)
    last = 0
    if (!wide.matches || document.hidden) return
    if (isStill()) {
      draw()
    } else {
      request = requestAnimationFrame(frame)
    }
  }

  document.addEventListener('visibilitychange', update)
  wide.addEventListener('change', update)
  still.addEventListener('change', update)
  window.addEventListener('resize', () => isStill() && update())
  new MutationObserver(() => isStill() && update()).observe(document.documentElement, { attributeFilter: ['data-theme'] })
  water.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(request)
    water.remove()
    sky.remove()
  })
  update()
}

function texture(gl, unit, wrap, filter) {
  const made = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, made)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
  return made
}

/* A texture we can paint into. */
function target(gl, unit, filter) {
  return { unit, texture: texture(gl, unit, gl.CLAMP_TO_EDGE, filter), buffer: gl.createFramebuffer() }
}

/* Run a shader over the whole canvas, or into a target of the same size. */
function paint(gl, { program, uniforms }, values, into, { width, height }) {
  gl.useProgram(program)
  if (into) {
    gl.activeTexture(gl.TEXTURE0 + into.unit)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.buffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, into.texture, 0)
  }
  for (const [name, { type, at }] of Object.entries(uniforms)) {
    const value = values[name]
    if (type === gl.SAMPLER_2D) gl.uniform1i(at, value)
    else if (type === gl.FLOAT) gl.uniform1f(at, value)
    else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, value)
    else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, value)
    else gl.uniform4fv(at, value)
  }
  gl.viewport(0, 0, width, height)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  if (into) gl.bindFramebuffer(gl.FRAMEBUFFER, null)
}

/* The same "random" values on every visit, so the rocks stay put. */
function randomPixels(count) {
  const data = new Uint8Array(count * 4)
  let n = 20260704
  for (let i = 0; i < data.length; i++) {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 1013904223) | 0
    data[i] = (n >>> 16) & 255
  }
  return data
}

function layer() {
  const canvas = document.createElement('canvas')
  canvas.className = 'ocean'
  canvas.setAttribute('aria-hidden', 'true')
  return canvas
}

function resize(canvas, width, height) {
  const w = Math.round(width)
  const h = Math.round(height)
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
}

/* Paint with 0 at x, clipped between `from` and `to`. */
function inside(ctx, x, from, to, height, scale, paint) {
  ctx.save()
  ctx.setTransform(scale, 0, 0, scale, x * scale, 0)
  ctx.beginPath()
  ctx.rect(from, 0, to - from, height)
  ctx.clip()
  paint()
  ctx.restore()
}

function build(gl, fragment) {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('ocean:', gl.getShaderInfoLog(shader))
      return null
    }
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, 'a')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  const uniforms = {}
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const { name, type } = gl.getActiveUniform(program, i)
    uniforms[name] = { type, at: gl.getUniformLocation(program, name) }
  }
  return { program, uniforms }
}
