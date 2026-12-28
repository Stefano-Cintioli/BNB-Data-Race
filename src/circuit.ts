import points from './data/shanghai.json'

// Local planar coordinates adapted from bacinger/f1-circuits, cn-2004.
// See /circuit-license.txt. Parameterize the racing line by distance.
const distances = [0]
for (let i = 1; i < points.length; i++) {
  const [x, y] = points[i]
  const [a, b] = points[i - 1]
  distances.push(distances[i - 1] + Math.hypot(x - a, y - b))
}
const length = distances[distances.length - 1]
export const outline = new Path2D('M' + points.join('L'))

export function at(progress: number) {
  const d = (((progress % 1) + 1) % 1) * length
  const i = distances.findIndex((s) => s > d)
  const [x, y] = points[i - 1]
  const t = (d - distances[i - 1]) / (distances[i] - distances[i - 1])
  return [x + t * (points[i][0] - x), y + t * (points[i][1] - y)]
}

// Signed change in heading with a short lookahead to ease into tight turns.
export function bend(progress: number) {
  const [x, y] = at(progress - 0.009)
  const [a, b] = at(progress + 0.009)
  const [u, v] = at(progress + 0.036)
  const turn = Math.atan2(v - b, u - a) - Math.atan2(b - y, a - x)
  return Math.tanh(Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.78)
}
