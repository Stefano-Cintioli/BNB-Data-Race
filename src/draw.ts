import { wideArtwork } from './artwork'
import { makeCar } from './car'
import { at, bend, outline } from './circuit'
import { type Race, lap } from './race'

let sky: HTMLImageElement | HTMLCanvasElement | undefined
const logo = new Image()
logo.src = '/mark.svg'
const cars = (['red', 'purple', 'blue', 'yellow', 'ghost'] as const).map(makeCar)
const colors = ['#ff3543', '#bd72ff', '#27acff', '#ffd00a']
const cyan = '#65fff5'
const gold = '#ffd42e'

export function renderer(canvas: HTMLCanvasElement) {
  // Only a running race needs the landscape skyline.
  if (!sky) {
    const image = new Image()
    image.onload = () => {
      sky = wideArtwork(image)
    }
    image.src = '/grid.webp'
  }
  const c = canvas.getContext('2d', { alpha: false })!
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let w = 0,
    h = 0
  const scenery = document.createElement('canvas')
  let scale = 1
  let pixelBudget = 1_440_000
  let sampleTime = 0
  let frames = 0
  let rearLane: number | undefined
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    scale = Math.min(window.devicePixelRatio, 1.6, 1920 / w, Math.sqrt(pixelBudget / (w * h)))
    scenery.width = 0
    canvas.width = w * scale
    canvas.height = h * scale
    c.scale(scale, scale)
  }
  // Rasterize the skyline and stands once per size. During the lap a single
  // pixel-aligned blit pans this layer behind the bend.
  function paintScenery(image: CanvasImageSource) {
    const horizon = h * 0.413
    const standsHeight = (h * 0.851 - horizon) * 0.52
    scenery.width = Math.ceil(w * 1.22 * scale)
    scenery.height = Math.ceil((horizon + standsHeight) * scale)
    const bg = scenery.getContext('2d', { alpha: false })!
    bg.scale(scale, scale)
    const width = Math.max(w * 1.22, h * 1.4)
    const left = (w * 1.22 - width) / 2
    bg.drawImage(image, 0, 0, 1672, 450, left, 0, width, horizon + 2)
    if (logo.naturalWidth) {
      const size = Math.min(width * 0.042, horizon * 0.162)
      for (const fraction of [0.123, 0.885]) {
        bg.drawImage(
          logo,
          left + fraction * width - size * 0.435,
          horizon * 0.745 - size * 0.5,
          size * 0.87,
          size,
        )
      }
    }
    bg.drawImage(image, 340, 413, 992, 37, 0, horizon, w * 1.22, standsHeight)
    bg.fillStyle = '#080c298a'
    bg.fillRect(0, horizon, w * 1.22, standsHeight)
    for (let row = 0; row < 9; row++) {
      const y = horizon + standsHeight * (row / 9) ** 1.2
      bg.fillStyle = '#13152e'
      bg.fillRect(0, y, w * 1.22, 2 + row * 0.65)
      bg.fillStyle = row % 3 === 0 ? '#7973c1' : '#39376b'
      bg.fillRect(0, y, w * 1.22, 1)
    }
  }
  function rect(color: string, x: number, y: number, width: number, height: number) {
    c.fillStyle = color
    c.fillRect(x, y, width, height)
  }
  function glow(color: string, x: number, y: number, radius: number, scaleY: number) {
    c.save()
    c.translate(x, y)
    c.scale(1, scaleY)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, radius)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    c.fillStyle = g
    c.fillRect(-radius, -radius, radius * 2, radius * 2)
    c.restore()
  }
  // Draw two ribbons behind the exhausts. Their ends lag the lane change,
  // while the hot cores follow the tail of the car.
  function trail(x: number, y: number, size: number, drift: number, streak: number) {
    const power = Math.min(1, streak / 8)
    const length = h * (0.027 + 0.12 * power)
    const spread = size * (0.032 + 0.045 * power)
    const bend = -drift * size * (0.3 + power * 0.35)
    c.save()
    c.translate(x, y)
    const fire = c.createLinearGradient(0, 0, 0, length)
    fire.addColorStop(0, '#fffbdc')
    fire.addColorStop(0.32, '#ffe139')
    fire.addColorStop(0.72, '#ff8d0dbb')
    fire.addColorStop(1, '#ff670000')
    c.fillStyle = fire
    for (const side of [-1, 1]) {
      const start = side * size * (29 / 128)
      const end = start + bend + side * length * 0.1
      const mid = start + bend * 0.15
      for (const width of [1.75, 0.85, 0.32]) {
        const radius = spread * width
        c.globalAlpha = Math.min(1, (0.28 + 0.25 * power) / (width * width))
        c.beginPath()
        c.moveTo(start - radius, -size * 0.025)
        c.quadraticCurveTo(mid - radius, length * 0.44, end, length)
        c.quadraticCurveTo(mid + radius, length * 0.44, start + radius, -size * 0.025)
        c.fill()
      }
    }
    c.restore()
  }
  function car(id: number, x: number, y: number, width: number, boost: boolean, clock: number, drift = 0) {
    c.save()
    c.translate(x, y)
    c.scale(width / 128, width / 128)
    // Lead with the nose, then straighten as the car settles into its lane.
    if (drift) c.transform(1, 0.09 * drift, -0.24 * drift, 1, 0, 0)
    rect('#050413ce', -66, -6, 132, 10)
    glow(boost ? '#ffff4da0' : '#ff321040', 0, 0, 85, 0.27)
    c.imageSmoothingEnabled = false
    c.drawImage(cars[id], -64, -72)
    if (id === 3) {
      if (logo.naturalWidth) c.drawImage(logo, -4, -36, 8, 9)
      const fire = boost ? 42 : 16
      for (const x of [-29, 29]) {
        glow(boost ? '#f9ff3c' : '#ff7524', x, 3, fire * 0.6, 1.65)
        const tail = reduced.matches ? fire : fire * (1 + 0.22 * Math.sin(Math.floor(clock * 24) * 27 + x))
        for (let k = 0; k < tail; k += 2) {
          const r = 5 * (1 - k / tail)
          rect(k < tail * 0.55 ? '#fffce7' : k < tail * 0.75 ? gold : '#fa6700', x - r, -7 + k, r * 2, 2.2)
        }
      }
    }
    c.restore()
  }

  // Fixed patterns keep effects independent of frame rate and the seeded deck.
  function sparks(x: number, y: number, size: number, age: number, precision: boolean) {
    const t = age / (precision ? 0.7 : 0.48)
    if (t >= 1) return
    c.save()
    c.translate(x, y)
    c.scale(size / 128, size / 128)
    c.globalAlpha = 1 - t * t
    for (let i = 0; i < (precision ? 38 : 22); i++) {
      const side = i % 2 ? -1 : 1
      const dx = side * (29 + (((i * 19) % 86) - 18) * t)
      const dy = -6 + (((i * 47) % 82) - 42) * t + 46 * t * t
      const color = i % 3 === 0 ? '#fffcd3' : precision ? '#7dff9c' : gold
      rect(color, dx, dy, 2, 3 + (i % 5))
      if (precision && i % 3 === 0) rect(color, dx - 3, dy + 2, 8, 2)
    }
    c.restore()
  }

  function speedLines(travel: number, velocity: number, turn: number) {
    const intensity = Math.min(1, (velocity - 0.75) * 0.8)
    if (intensity <= 0) return
    // Restrict the effect to the margins so the central reading area stays clear.
    c.save()
    for (let i = 0; i < 32; i++) {
      const side = i % 2 ? 1 : -1
      const phase = (i * 0.413 + travel * 1.35) % 1
      const x = w * (0.5 + side * (0.3 + phase * 0.21))
      const y = h * (0.43 + ((i * 47) % 100) / 225)
      const length = 0.09 + intensity * 0.3
      c.globalAlpha = intensity * Math.sin(Math.PI * phase) * 0.62
      c.fillStyle = i % 3 ? '#c5d9ff' : '#ffdf61'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (x - w * (0.5 + turn * 0.1)) * length, y + (y - h * 0.41) * length)
      c.lineTo(x, y + 1 + intensity * 1.7)
      c.fill()
    }
    c.restore()
  }

  function map(race: Race) {
    const width = Math.min(w * 0.15, h * 0.117, 118)
    c.save()
    c.translate(Math.max(19, w * 0.035), h * 0.95 - width * 0.88)
    c.scale(width / 1101, width / 1101)
    c.lineWidth = 34
    c.strokeStyle = '#e3e7ffb0'
    c.lineJoin = 'round'
    c.stroke(outline)
    for (let i = 0; i < 4; i++) {
      const [x, y] = at(Math.min(1, (i === 3 ? race.distance : race.rival(i)) / lap))
      c.fillStyle = colors[i]
      c.strokeStyle = '#09091b'
      c.lineWidth = 15
      c.beginPath()
      c.arc(x, y, ((i === 3 ? 6 : 3.5) * 1101) / width, 0, Math.PI * 2)
      c.fill()
      c.stroke()
    }
    if (race.ghost) {
      const [x, y] = at(race.ghost.distance / lap)
      c.strokeStyle = cyan
      c.lineWidth = (2 * 1101) / width
      c.beginPath()
      c.arc(x, y, (8 * 1101) / width, 0, Math.PI * 2)
      c.stroke()
    }
    c.restore()
  }

  function draw(race: Race, dt: number) {
    // Reduce only the road's backing resolution on a slow display. The DOM
    // questions, controls and HUD stay sharp and the simulation clock is unchanged.
    const pixels = canvas.width * canvas.height
    if (dt > 0 && dt < 0.1 && pixels > 540_000) {
      sampleTime += dt
      frames++
      if (sampleTime >= 0.8) {
        if (frames / sampleTime < 52) {
          pixelBudget = Math.max(540_000, Math.floor(pixels * 0.7))
          resize()
        }
        frames = 0
        sampleTime = 0
      }
    }
    const motion = !reduced.matches
    const turn = bend(race.distance / lap)
    const travel = motion ? race.travel : race.distance * 0.6
    const boost = race.answered && race.speed > 1
    const kick = Math.max(0, 1 - race.impactAge / 0.21)
    const steer = motion ? race.lane - race.steering : 0
    const velocity = motion ? race.velocity : 0
    const pace = Math.min(1, velocity / 2)
    const horizon = h * (0.413 - 0.019 * pace)
    const depth = h * 0.851 - horizon
    const edge = Math.min(w * 0.52, h * 0.99)
    // Project each strip of road, from the vanishing point (0) to the car (1).
    const center = (q: number) => w * 0.5 + turn * edge * 0.43 * (1 - q) ** 2
    const half = (q: number) => edge * (0.065 + 0.935 * q)
    const y = (q: number) => horizon + q * depth
    const size = Math.min(w * 0.275, h * 0.32)
    c.imageSmoothingEnabled = true
    rect('#151433', 0, 0, w, h)
    if (sky) {
      if (!scenery.width) paintScenery(sky)
      const pan = motion ? turn * (0.04 + pace * 0.05) + steer * 0.01 : 0
      c.save()
      c.resetTransform()
      c.drawImage(scenery, Math.round(-w * (0.11 + pan) * scale), Math.round((horizon - h * 0.413) * scale))
      c.restore()
    }
    c.save()
    // Bank the road, keeping the skyline and stands level. This also avoids
    // resampling the two largest images under a skew on every frame.
    if (motion) {
      const bank = (turn * 0.024 + steer * 0.015) * pace
      c.transform(1, bank, 0, 1, 0, (-bank * w) / 2)
      if (kick) {
        const amplitude = kick * (boost ? 1.8 : 4)
        c.translate(amplitude * Math.sin(90 * race.impactAge), amplitude * Math.cos(65 * race.impactAge))
      }
    }

    function band(from: number, to: number, l: number, r: number, color: string) {
      const x1 = center(from),
        x2 = center(to),
        a = half(from),
        b = half(to)
      const top = y(from),
        bottom = y(to)
      c.fillStyle = color
      c.beginPath()
      c.moveTo(x1 + a * l, top)
      c.lineTo(x1 + a * r, top)
      c.lineTo(x2 + b * r, bottom + 0.85)
      c.lineTo(x2 + b * l, bottom + 0.85)
      c.closePath()
      c.fill()
    }

    // The centerline is quadratic in depth. Trace stationary rails in a
    // single pass each, reserving the strip loop for moving road markings.
    function rail(l: number, r: number, color: string | CanvasGradient, raise = 0) {
      const end = 1.42
      const a = half(0)
      const b = half(end)
      const control = w / 2 + turn * edge * 0.43 * (1 - end)
      const middle = (a + b) / 2
      const top = horizon - a * raise
      const bottom = y(end) - b * raise
      c.fillStyle = color
      c.beginPath()
      c.moveTo(center(0) + a * l, top)
      c.lineTo(center(0) + a * r, top)
      c.quadraticCurveTo(control + middle * r, (top + bottom) / 2, center(end) + b * r, bottom)
      c.lineTo(center(end) + b * l, bottom)
      c.quadraticCurveTo(control + middle * l, (top + bottom) / 2, center(0) + a * l, top)
      c.fill()
    }
    const gradient = c.createLinearGradient(0, horizon, 0, h)
    gradient.addColorStop(0, '#524577')
    gradient.addColorStop(0.42, '#221f41')
    gradient.addColorStop(1, '#09091b')
    rail(-1.03, 1.03, gradient)
    for (let i = 0; i < 80; i++) {
      const q = i / 56,
        next = (i + 1) / 56
      const z = 1 / (q + 0.04) + travel * 2.2
      if (Math.floor(z * 8) % 2 === 0) band(q, next, -1, 1, '#0e0d2418')
      if (Math.floor(z * 3) % 2 === 0) band(q, next, -0.012, 0.012, '#e2dcf6')
      const curb = Math.floor(z * 6) % 2 === 0 ? '#ffba08' : '#131027'
      for (const s of [-1, 1]) {
        band(q, next, s, s * 1.075, curb)
      }
    }
    for (const s of [-1, 1]) {
      rail(s * 0.965, s, '#ffe58a')
      rail(s * 1.075, s * 1.22, '#100f28')
      rail(s * 1.21, s * 1.52, '#08091a')
      rail(s * 1.21, s * 1.24, '#595886', 0.12)
      rail(s * 1.24, s * 1.32, '#262745', 0.12)
      rail(s * 1.32, s * 1.34, '#f2c343', 0.12)
      rail(s * 1.34, s * 1.56, '#08091a', 0.12)
      rail(s * 1.21, s * 1.223, '#ffb30b')
      rail(s * 1.21, s * 1.229, '#b7b2c8', 0.049)
      rail(s * 1.21, s * 1.232, '#524c74', 0.065)
      rail(s * 1.21, s * 1.225, '#fdf5ec', 0.08)
    }
    if (!race.answered) {
      const side = race.lane === 0 ? -1 : 1
      rail(side * 0.018, side * 0.96, race.closeWindow ? '#ffcf2030' : '#ffcf2012')
    }
    // Reflectors, roadside panels and light trails travel at the speed of the car.
    for (let i = 22; i >= 0; i--) {
      const z = (i + 1 - ((travel * 5) % 1)) * 0.44
      const q = 1 / z - 0.04
      if (q > 1.36) continue
      const a = half(q)
      for (const s of [-1, 1]) {
        const x = center(q) + s * a * 1.215
        const top = y(q) - a * 0.035
        glow('#ff941fd9', x, top, a * 0.11, 0.54)
        rect('#ffe580', x - a * 0.022, top, a * 0.044, a * 0.02)
        if ((i + Math.floor(travel * 5)) % 11 === 0) {
          const u = x + s * a * 0.38
          rect('#0c0b21', u - a * 0.025, top - a * 0.46, a * 0.05, a * 0.6)
          rect('#efb804', u - a * 0.16, top - a * 0.5, a * 0.32, a * 0.32)
          rect('#101026', u - a * 0.15, top - a * 0.49, a * 0.3, a * 0.3)
          if (logo.naturalWidth) c.drawImage(logo, u - a * 0.092, top - a * 0.447, a * 0.184, a * 0.215)
        }
      }
    }
    // Perspective streaks in the tarmac and reflected lights in each gutter.
    for (let i = 1; i <= 74; i++) {
      const q = 1 / (((i * 0.873 - ((travel * 1.7) % 4) + 4) % 4) + 0.7)
      const pos = ((i * 173) % 101) / 55 - 0.92
      band(q, q + q * 0.06, pos, pos + 0.005, '#b9c5ff15')
      if (i % 2 === 1) {
        const outside = (i % 4 === 1 ? 1 : -1) * (0.94 - Math.abs(pos) * 0.06)
        band(q, q + q * 0.05, outside, outside + 0.013, '#ffaf123d')
      }
    }

    if (race.distance > lap - 2) {
      const q = 1 / (1 + (lap - race.distance) * 1.55)
      for (let r = 0; r < 3; r++)
        for (let i = -15; i < 15; i++) {
          const f = q + (r - 2) * 0.055 * q
          band(f, f + 0.055 * q, i / 15, (i + 1) / 15, (i + r) % 2 === 0 ? '#fff' : '#060617')
        }
    }

    if (!race.answered) {
      const q = 0.15 + 0.85 * race.progress ** 2
      const a = half(q)
      for (const s of [-1, 1]) {
        const color = (s === 1) === (race.lane === 1) ? '#ffcf17' : '#949cff'
        const x = center(q) + s * a
        const height = h * (0.075 + 0.23 * q)
        band(q, q + 0.024, s * 0.01, s, color)
        glow(color + '69', x, y(q), a * 0.34, 0.35)
        rect('#0b0d23', x - a * 0.024, y(q) - height, a * 0.048, height)
        rect(color, x - a * 0.013, y(q) - height, a * 0.026, height)
        rect(color, x - a * 0.035, y(q) - height, a * 0.07, height * 0.06)
      }
      rect('#fff', center(q) - 2, y(q) - h * 0.07, 4, h * 0.07)
    }

    if (motion) speedLines(travel, velocity, turn)
    if (motion && boost) {
      for (let i = 0; i < 34; i++) {
        const q = (i * 0.123 + travel * 1.75) % 1
        const start = (i % 2 ? 1 : -1) * (0.69 + ((i * 71) % 13) * 0.06)
        band(q, q + q * 0.18, start, start + 0.007, '#ffed825e')
      }
    }
    const racers = race.rivalTimes
      .map((_, i) => {
        const gap = race.rival(i) - race.distance
        const q = 1 - 0.535 * Math.atan(gap)
        return { i, q }
      })
      .sort((a, b) => a.q - b.q)
    for (const { i, q } of racers) {
      if (q > 1.65) continue
      const lane = (i - 1) * 0.72 + Math.sin(i * 11 + race.distance * 1.2) * 0.07
      car(i, center(q) + half(q) * lane, y(q), size * q * 0.8, false, race.elapsed)
    }

    if (race.ghost) {
      // Tuck the translucent replay toward the inside of its lane so two
      // perfectly matched runs still show both cars. It never affects rank.
      const ghost = race.ghost
      const q = 1 - 0.33 * Math.atan(ghost.distance - race.distance)
      if (q < 1.48) {
        const x = center(q) + half(q) * (ghost.steering - 0.5) * 0.53
        const width = size * q * 0.76
        c.save()
        glow('#43fbf3cc', x, y(q), width * 0.77, 0.27)
        c.globalAlpha = 0.7
        car(4, x, y(q), width, false, race.elapsed)
        c.globalAlpha = 1
        // As the replay falls behind the player, fade into the HUD without
        // leaving its label hovering over the yellow car.
        if (q < 1.1) {
          const tag = Math.min(y(q) - width * 0.6, y(1) - size * 0.58)
          rect('#021420', x - 27, tag - 17, 54, 17)
          c.font = 'bold 11px sans-serif'
          c.fillStyle = cyan
          c.textAlign = 'center'
          c.fillText('GHOST', x, tag - 5)
        }
        c.restore()
      }
    }
    // A slower visual rear axle carries the tilt past the initial steering
    // impulse. This never changes gate selection or the recorded replay.
    if (rearLane === undefined || !motion) rearLane = race.steering
    rearLane += (race.steering - rearLane) * (1 - Math.exp(-dt * 10))
    const drift = Math.max(-1, Math.min(1, (race.steering - rearLane) * 2.15))
    const x = w / 2 + (race.steering - 0.5) * edge - drift * size * 0.0625
    const bob = motion ? Math.sin(race.elapsed * 48) * pace : 0
    if (motion && race.streak > 0) trail(x, y(1) + bob, size, drift, race.streak)
    car(3, x, y(1) + bob, size, boost, race.elapsed, drift)
    if (race.answered) {
      if (motion && boost) sparks(x, y(1), size, race.impactAge, race.nearMiss)
      if (race.nearMiss) glow('#aeff7366', x, y(1), size * 0.8, 0.24)
      const flash = motion ? kick : 0
      if (flash > 0) {
        c.globalAlpha = flash * 0.28
        rect(boost ? '#a3ff58' : '#ff1822', 0, 0, w, h)
        c.globalAlpha = 1
      }
    }
    c.restore()
    const shadow = c.createLinearGradient(0, h * 0.8, 0, h)
    shadow.addColorStop(0, 'transparent')
    shadow.addColorStop(1, '#03051ddb')
    c.fillStyle = shadow
    c.fillRect(0, h * 0.8, w, h * 0.2)
    map(race)
  }
  resize()
  return { resize, draw }
}
