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
  let w = 0,
    h = 0
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    const scale = Math.min(window.devicePixelRatio, 1.6, 1920 / w)
    canvas.width = w * scale
    canvas.height = h * scale
    c.scale(scale, scale)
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
  function car(id: number, x: number, y: number, width: number, boost: boolean, clock: number) {
    c.save()
    c.translate(x, y)
    c.scale(width / 128, width / 128)
    rect('#050413ce', -66, -6, 132, 10)
    glow(boost ? '#ffff4da0' : '#ff321040', 0, 0, 85, 0.27)
    c.imageSmoothingEnabled = false
    c.drawImage(cars[id], -64, -72)
    if (id === 3) {
      if (logo.naturalWidth) c.drawImage(logo, -4, -36, 8, 9)
      const fire = boost ? 42 : 16
      for (const x of [-29, 29]) {
        glow(boost ? '#f9ff3c' : '#ff7524', x, 3, fire * 0.6, 1.65)
        const tail = fire * (1 + 0.22 * Math.sin(Math.floor(clock * 24) * 27 + x))
        for (let k = 0; k < tail; k += 2) {
          const r = 5 * (1 - k / tail)
          rect(k < tail * 0.55 ? '#fffce7' : k < tail * 0.75 ? gold : '#fa6700', x - r, -7 + k, r * 2, 2.2)
        }
      }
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

  function draw(race: Race) {
    const turn = bend(race.distance / lap)
    const horizon = h * 0.413
    const depth = h * 0.438
    const edge = Math.min(w * 0.52, h * 0.99)
    // Project each strip of road, from the vanishing point (0) to the car (1).
    const center = (q: number) => w * 0.5 + turn * edge * 0.43 * (1 - q) ** 2
    const half = (q: number) => edge * (0.065 + 0.935 * q)
    const y = (q: number) => horizon + q * depth
    const size = Math.min(w * 0.275, h * 0.32)
    const travel = race.distance
    const boost = race.speed > 1
    c.imageSmoothingEnabled = true
    rect('#050726', 0, 0, w, h)
    if (sky) {
      const width = Math.max(w * 1.22, h * 1.4)
      const left = (w - width) / 2 - turn * w * 0.08
      c.drawImage(sky, 0, 0, 1672, 450, left, 0, width, horizon + 2)
      if (logo.naturalWidth) {
        const size = Math.min(width * 0.042, horizon * 0.162)
        for (const fraction of [0.123, 0.885]) {
          c.drawImage(
            logo,
            left + fraction * width - size * 0.435,
            horizon * 0.745 - size * 0.5,
            size * 0.87,
            size,
          )
        }
      }
    }
    // Extend the skyline with layers of grandstand lights behind the barriers.
    rect('#151433', 0, horizon, w, h)
    const standsHeight = depth * 0.52
    if (sky) {
      c.drawImage(sky, 340, 413, 992, 37, 0, horizon, w, standsHeight)
      rect('#080c298a', 0, horizon, w, standsHeight)
    }
    for (let row = 0; row < 9; row++) {
      const y = horizon + standsHeight * (row / 9) ** 1.2
      rect('#13152e', 0, y, w, 2 + row * 0.65)
      rect(row % 3 === 0 ? '#7973c1' : '#39376b', 0, y, w, 1)
    }

    const gradient = c.createLinearGradient(0, horizon, 0, h)
    gradient.addColorStop(0, '#524577')
    gradient.addColorStop(0.42, '#221f41')
    gradient.addColorStop(1, '#09091b')
    c.fillStyle = gradient
    c.beginPath()
    c.moveTo(center(0) + half(0) * 1.03, horizon)
    for (const side of [-1, 1]) {
      for (let n = 0; n <= 40; n++) {
        const q = (side === -1 ? n : 40 - n) / 28
        c.lineTo(center(q) + side * half(q) * 1.03, y(q))
      }
    }
    c.fill()

    function band(from: number, to: number, l: number, r: number, color: string, raise = 0) {
      const x1 = center(from),
        x2 = center(to),
        a = half(from),
        b = half(to)
      const top = y(from) - a * raise,
        bottom = y(to) - b * raise
      c.fillStyle = color
      c.beginPath()
      c.moveTo(x1 + a * l, top)
      c.lineTo(x1 + a * r, top)
      c.lineTo(x2 + b * r, bottom + 0.85)
      c.lineTo(x2 + b * l, bottom + 0.85)
      c.closePath()
      c.fill()
    }

    for (let i = 0; i < 77; i++) {
      const q = i / 56,
        next = (i + 1) / 56
      const z = 1 / (q + 0.04) + travel * 2.2
      if (Math.floor(z * 8) % 2 === 0) band(q, next, -1, 1, '#0e0d2418')
      if (Math.floor(z * 3) % 2 === 0) band(q, next, -0.012, 0.012, '#e2dcf6')
      const curb = Math.floor(z * 6) % 2 === 0 ? '#ffba08' : '#131027'
      for (const s of [-1, 1]) {
        band(q, next, s * 0.965, s, '#ffe58a')
        band(q, next, s, s * 1.075, curb)
        band(q, next, s * 1.075, s * 1.21, '#100f28')
        band(q, next, s * 1.21, s * 1.52, '#08091a')
        band(q, next, s * 1.21, s * 1.24, '#595886', 0.12)
        band(q, next, s * 1.24, s * 1.32, '#262745', 0.12)
        band(q, next, s * 1.32, s * 1.34, '#f2c343', 0.12)
        band(q, next, s * 1.34, s * 1.56, '#08091a', 0.12)
        band(q, next, s * 1.21, s * 1.223, '#ffb30b')
        band(q, next, s * 1.21, s * 1.229, '#b7b2c8', 0.049)
        band(q, next, s * 1.21, s * 1.232, '#524c74', 0.065)
        band(q, next, s * 1.21, s * 1.225, '#fdf5ec', 0.08)
      }
      if (!race.answered) {
        const side = race.lane === 0 ? -1 : 1
        band(q, next, side * 0.018, side * 0.96, '#ffcf2012')
      }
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
      const q = 1 / (((i * 0.873 - travel * 1.7 + 120) % 4) + 0.7)
      const pos = ((i * 173) % 101) / 55 - 0.92
      band(q, q + q * 0.06, pos, pos + 0.005, '#b9c5ff15')
      if (i % 2 === 1) {
        const outside = (i % 4 === 1 ? 1 : -1) * (0.94 - Math.abs(pos) * 0.06)
        band(q, q + q * 0.05, outside, outside + 0.013, '#ffaf123d')
      }
    }

    if (travel > lap - 2) {
      const q = 1 / (1 + (lap - travel) * 1.55)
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

    const racers = race.rivalTimes
      .map((_, i) => {
        const gap = race.rival(i) - race.distance
        const q = 1 - 0.535 * Math.atan(gap)
        return { i, q }
      })
      .sort((a, b) => a.q - b.q)
    for (const { i, q } of racers) {
      if (q > 1.65) continue
      const lane = (i - 1) * 0.72 + Math.sin(i * 11 + travel * 1.2) * 0.07
      car(i, center(q) + half(q) * lane, y(q), size * q * 0.8, false, race.elapsed)
    }

    if (race.ghost) {
      // Tuck the translucent replay toward the inside of its lane so two
      // perfectly matched runs still show both cars. It never affects rank.
      const ghost = race.ghost
      const q = 1 - 0.33 * Math.atan(ghost.distance - travel)
      if (q < 1.48) {
        const x = center(q) + half(q) * (ghost.steering - 0.5) * 0.53
        const width = size * q * 0.76
        c.save()
        glow('#43fbf3cc', x, y(q), width * 0.77, 0.27)
        c.globalAlpha = 0.7
        car(4, x, y(q), width, false, race.elapsed)
        c.globalAlpha = 1
        const tag = Math.min(y(q) - width * 0.6, y(1) - size * 0.58)
        rect('#021420', x - 27, tag - 17, 54, 17)
        c.font = 'bold 11px sans-serif'
        c.fillStyle = cyan
        c.textAlign = 'center'
        c.fillText('GHOST', x, tag - 5)
        c.restore()
      }
    }
    const x = w / 2 + (race.steering - 0.5) * edge
    car(3, x, y(1) + Math.sin(travel * 68) * 0.8, size, boost, race.elapsed)
    if (race.answered) {
      const flash = Math.max(0, 1 - (race.progress - 1) * 7)
      if (flash > 0) {
        c.globalAlpha = flash * 0.28
        rect(boost ? '#a3ff58' : '#ff1822', 0, 0, w, h)
        c.globalAlpha = 1
      }
    }
    if (boost) {
      for (let i = 0; i < 34; i++) {
        const q = (i * 0.123 + travel * 1.75) % 1
        const start = (i % 2 ? 1 : -1) * (0.69 + ((i * 71) % 13) * 0.06)
        band(q, q + q * 0.18, start, start + 0.007, '#ffed825e')
      }
    }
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
