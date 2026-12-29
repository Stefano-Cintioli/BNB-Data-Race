// Paint ramps, from the brightest reflected light to the underside of the body.
const paints = {
  yellow: ['#fffdb2', '#ffed18', '#ffb500', '#e48204', '#963908', '#451807'],
  red: ['#ffe5bc', '#ff8167', '#ff2633', '#be1027', '#7c0e25', '#390d19'],
  ghost: ['#ffffff', '#d8ffff', '#58fff4', '#00e0ee', '#029bbd', '#0b6688'],
  blue: ['#cdfaff', '#61ddff', '#1782ff', '#104bea', '#152690', '#0c114b'],
  purple: ['#fff1ff', '#ed98ff', '#bd45ff', '#7e24da', '#541381', '#2b0e48'],
}

// Build once per vehicle. The two exhausts are centered on (35,66) and (93,66).
export function makeCar(color: keyof typeof paints): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 72
  const ctx = canvas.getContext('2d')!
  const [glint, light, paint, shade, dark, deep] = paints[color]
  const ink = '#06030e',
    black = '#120f20',
    carbon = '#272238',
    steel = '#605270'
  const rect = (c: string, x: number, y: number, w: number, h = 1) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  const bevel = (c: string, x: number, y: number, w: number, h: number) => {
    rect(c, x + 1, y, w - 2, h)
    rect(c, x, y + 1, w, h - 2)
  }

  // Draw one half in whole pixels, then reflect it across the center line.
  for (let side = 0; side < 2; side++) {
    ctx.setTransform(side ? -1 : 1, 0, 0, 1, side * 128, 0)
    // Rear tires, sidewall highlights and diffuser.
    rect(ink, 5, 40, 59, 31)
    bevel(ink, 0, 51, 10, 21)
    for (let i = 0; i < 5; i++) {
      const y = 40 + i * 3
      rect(ink, 4 - i, y, 8, 5)
      rect(i < 3 ? glint : steel, 5 - i, y, 1, 5)
    }
    for (let i = 0; i < 5; i++) {
      rect(i < 3 ? carbon : black, 5, 46 + i * 5, 2, 4)
      rect(i < 3 ? carbon : black, 2, 55 + i * 3, 2, 2)
    }
    rect(carbon, 54, 68, 10)
    for (const x of [44, 51]) rect(steel, x, 65, 1, 5)

    // Roof, C-pillars and sun slats.
    const roof = [41, 37, 35, 33, 32, 31, 30, 29, 28, 27, 27, 26, 25, 24, 24, 23, 22, 21]
    for (let y = 0; y < 26; y++) {
      const x = roof[y] ?? 21
      rect(ink, x, y, 64 - x)
      if (!y) continue
      rect(y < 3 ? light : paint, x + 1, y, y < 5 ? 63 - x : 3)
      rect(glint, x + 1, y, y < 4 ? 10 : 1)
      if (y >= 6 && y % 3 === 0) {
        rect(carbon, x + 5, y, 59 - x)
        rect(steel, x + 6, y, 7)
        rect('#ffc684', x + 5, y, 3)
      }
    }
    bevel(ink, 10, 20, 10, 7)
    rect(paint, 12, 21, 5)
    rect(steel, 11, 22, 1, 3)
    rect(carbon, 12, 22, 5, 3)
    rect(ink, 17, 24, 7, 3)

    // Flared wheel arches and trunk.
    for (let i = 0; i < 10; i++) {
      const x = 18 - i
      rect(ink, x - 1, 26 + i, 3)
      rect(i % 4 === 2 ? light : paint, x, 26 + i, 64 - x)
      rect(glint, x + 1, 26 + i, 2)
      rect(deep, 23 - Math.floor(i / 3), 26 + i, 1)
    }
    rect(shade, 23, 31, 41, 3)
    rect(light, 24, 31, 40)
    rect(dark, 22, 34, 42)
    rect(glint, 21, 28, 5)
    rect(glint, 26, 28, 1, 2)
    bevel(ink, 6, 35, 10, 15)
    rect(paint, 7, 36, 8, 5)
    rect(light, 8, 36, 6)
    rect(shade, 8, 41, 4, 6)
    rect(glint, 10, 35, 2, 5)
    rect(ink, 9, 46, 55, 21)
    rect(shade, 10, 47, 5, 15)
    rect(dark, 10, 51, 2, 9)

    // Wing, end plates and struts.
    bevel(ink, 17, 14, 5, 12)
    rect(paint, 18, 15, 1, 8)
    rect(ink, 21, 16, 43, 5)
    rect(steel, 20, 16, 44)
    rect('#d2bbad', 22, 16, 23)
    rect(carbon, 22, 17, 42)
    rect(ink, 38, 19, 3, 12)
    rect(steel, 38, 20, 1, 10)
    rect(black, 37, 29, 5, 2)

    // Inset grille and illuminated taillights.
    rect(ink, 13, 35, 51, 11)
    rect(black, 47, 36, 17, 8)
    rect(carbon, 47, 36, 17)
    for (let i = 0; i < 3; i++) rect(ink, 48, 38 + i * 2, 3)
    bevel('#820411', 14, 35, 32, 10)
    bevel('#ff0b0b', 15, 36, 30, 8)
    for (const x of [16, 26, 36]) {
      rect('#ff492a', x, 37, 8, 6)
      for (let i = 0; i < 4; i++) {
        rect('#fffde5', x + 2 * i, 38, 1, 2)
        rect('#fff6d7', x + 2 * i, 41, 1, 2)
      }
    }

    // Bumper, recessed plate and vents.
    rect(paint, 13, 46, 51, 10)
    rect(light, 14, 46, 50, 2)
    rect(glint, 15, 47, 49)
    rect(light, 14, 48, 2, 6)
    rect(glint, 15, 48, 2, 3)
    rect(light, 17, 48, 10)
    rect(shade, 19, 53, 19)
    rect(shade, 45, 51, 2, 4)
    rect(shade, 15, 54, 49, 2)
    rect(dark, 14, 56, 50, 6)
    rect(shade, 17, 57, 47, 4)
    bevel(ink, 19, 56, 14, 4)
    rect(deep, 19, 56, 15)
    rect(paint, 15, 61, 49, 3)
    rect(light, 10, 64, 20)
    rect(shade, 10, 65, 20)
    rect(deep, 48, 50, 16, 13)
    rect('#c0b3ac', 51, 51, 13, 11)
    rect(black, 52, 52, 12, 9)
    rect(steel, 54, 53, 1)

    // Chrome exhaust rim and dark bore.
    bevel(ink, 27, 61, 16, 9)
    bevel(steel, 29, 62, 12, 8)
    rect('#fff8cf', 31, 62, 8)
    bevel(ink, 30, 63, 10, 6)
  }
  ctx.resetTransform()
  return canvas
}
