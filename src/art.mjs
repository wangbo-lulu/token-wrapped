// Build the cover sculpture once. A stack of shaded cross-sections follows
// a trefoil in 3D, painted back to front. CSS moves the finished layer.
export function sculpture(canvas) {
  const g = canvas.getContext('2d')
  const tau = 2 * Math.PI
  const { sin, cos, hypot } = Math
  function point(t) {
    const x = 112 * (sin(t) + 2 * sin(2 * t))
    const y = 112 * (cos(t) - 2 * cos(2 * t))
    const z = 135 * sin(3 * t + .22)
    return [x * .96 + z * .28, y * .96 + z * .28, z - x * .28 - y * .28]
  }
  const rings = []
  for (let i = 0; i < 510; i++) {
    const t = tau * i / 510
    const [x, y, z] = point(t)
    const [a, b, c] = point(t + .001)
    const angle = Math.atan2(b - y, a - x)
    const r = 75 + 10 * cos(t * 3 + 1.2)
    const depth = Math.abs(c - z) / hypot(a - x, b - y, c - z)
    rings.push({ x, y, z, angle, r, depth })
  }
  g.scale(2, 2)
  g.translate(430, 440)
  g.rotate(-.24)
  for (const { x, y, z, angle, r, depth } of rings.sort((a, b) => a.z - b.z)) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    const sheen = .43 + .21 * sin(angle - .7)
    const paint = g.createLinearGradient(0, -r, 0, r)
    for (const [at, color] of [
      [0, '#8cc9ff'], [.06, '#2051d9'], [sheen * .66, '#0d3be0'],
      [sheen, '#88c3ff'], [sheen + .085, '#396dfb'],
      [.79, '#1038cd'], [.95, '#061c7c'], [1, '#548aff']
    ]) paint.addColorStop(at, color)
    g.beginPath()
    g.ellipse(0, 0, Math.max(5.8, r * depth), r, 0, 0, tau)
    g.fillStyle = paint
    g.fill()
    g.fillStyle = 'rgba(1,14,81,' + Math.max(0, .19 - z / 750) + ')'
    g.fill()
    g.strokeStyle = 'rgba(216,241,255,.78)'
    g.lineWidth = 1.45
    g.stroke()
    g.restore()
  }
}

// Northern sky and layered ridgelines. Fixed coordinates keep the scene
// reproducible across replays, without loading an image or a font.
export function nightSky(canvas) {
  const g = canvas.getContext('2d')
  const { width: w, height: h } = canvas
  let seed = 91
  const random = () => ((seed = Math.imul(16807, seed) >>> 0) / 4294967296)
  for (let i = 0; i < 670; i++) {
    const x = w * random(), y = h * random() * .9
    const radius = random() ** 4 * 2.1 + .38
    g.fillStyle = 'rgba(221,235,255,' + (.14 + random() * .76) + ')'
    g.beginPath()
    g.arc(x, y, radius, 0, 2 * Math.PI)
    g.fill()
  }
  for (let i = 0; i < 22; i++) {
    g.save()
    g.translate(w * .7, h * .43)
    const r = h * (.19 + random() * .67), start = random() * 6
    g.beginPath()
    g.arc(0, 0, r, start, start + random() * .67)
    g.strokeStyle = 'rgba(178,209,255,' + (.05 + random() * .19) + ')'
    g.lineWidth = 1.4
    g.stroke()
    g.restore()
  }
  for (let layer = 0; layer < 5; layer++) {
    g.beginPath()
    g.moveTo(0, h)
    for (let x = 0; x <= w; x++) {
      const u = x / w, k = 9 * u + layer * 2
      const ridge = .036 * Math.sin(k) + .018 * Math.sin(3.1 * k) + .009 * Math.cos(7.5 * k)
      const valley = .08 * Math.sin(u * Math.PI)
      g.lineTo(x, h * (.765 + layer * .043 + ridge + valley + .004 * random()))
    }
    g.lineTo(w, h)
    g.fillStyle = ['#345693', '#1d3c76', '#152e5d', '#0f2146', '#09172e'][layer]
    g.fill()
  }
}
