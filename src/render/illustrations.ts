import { outlines } from '../levels'
import { tau, type Point } from '../math'

type Ctx = CanvasRenderingContext2D

function poly(c: Ctx, path: Point[]) {
  c.beginPath()
  for (let i = 0; i < path.length; i++) {
    if (i) c.lineTo(path[i].x, path[i].y)
    else c.moveTo(path[i].x, path[i].y)
  }
  c.closePath()
}

function grad(c: Ctx, x: number, y: number, r: number, light: string, dark: string) {
  const g = c.createRadialGradient(x, y, r * 0.08, x * 0.3, y * 0.3, r)
  g.addColorStop(0, light)
  g.addColorStop(1, dark)
  return g
}

function vgrad(c: Ctx, y0: number, y1: number, top: string, bottom: string) {
  const g = c.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, top)
  g.addColorStop(1, bottom)
  return g
}

function fillBase(c: Ctx, fill: string | CanvasGradient) {
  c.fillStyle = fill
  c.fillRect(-420, -420, 840, 840)
}

function oval(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
  rot = 0,
) {
  c.save()
  c.translate(x, y)
  if (rot) c.rotate(rot)
  c.beginPath()
  c.ellipse(0, 0, rx, ry, 0, 0, tau)
  c.fillStyle = fill
  c.fill()
  c.restore()
}

function dot(c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient) {
  oval(c, x, y, r, r, fill)
}

function shine(c: Ctx, x: number, y: number, rx: number, ry: number, rot = -0.45, alpha = 0.42) {
  oval(c, x, y, rx, ry, `rgba(255,255,255,${alpha})`, rot)
}

function eye(c: Ctx, x: number, y: number, r = 24) {
  dot(c, x, y, r, '#3b2c27')
  dot(c, x - r * 0.32, y - r * 0.34, r * 0.36, '#ffffff')
  dot(c, x + r * 0.28, y + r * 0.25, r * 0.16, 'rgba(255,255,255,0.75)')
}

function cheek(c: Ctx, x: number, y: number, rx = 30, ry = 18) {
  oval(c, x, y, rx, ry, 'rgba(255,134,154,0.45)')
}

function smile(c: Ctx, x: number, y: number, r = 34, width = 10, color = '#4f3830') {
  c.save()
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = 'round'
  c.beginPath()
  c.arc(x, y, r, 0.2 * Math.PI, 0.8 * Math.PI)
  c.stroke()
  c.restore()
}

function face(c: Ctx, x = 0, y = 0, scale = 1) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  eye(c, -66, -18, 22)
  eye(c, 66, -18, 22)
  cheek(c, -108, 22, 28, 17)
  cheek(c, 108, 22, 28, 17)
  smile(c, 0, 12, 34, 10)
  c.restore()
}

function strokeLine(c: Ctx, pts: number[][], color: string, width: number, close = false) {
  c.save()
  c.beginPath()
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  if (close) c.closePath()
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = c.lineJoin = 'round'
  c.stroke()
  c.restore()
}

function fillPoly(c: Ctx, pts: number[][], fill: string | CanvasGradient) {
  c.beginPath()
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fillStyle = fill
  c.fill()
}

function starShape(c: Ctx, cx: number, cy: number, outer: number, inner: number, fill: string) {
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10 - Math.PI / 2
    const r = i % 2 ? inner : outer
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    if (i) c.lineTo(x, y)
    else c.moveTo(x, y)
  }
  c.closePath()
  c.fillStyle = fill
  c.fill()
}

function windowPane(c: Ctx, x: number, y: number, w: number, h: number) {
  c.save()
  c.fillStyle = '#bfe9ff'
  c.strokeStyle = '#fff5e4'
  c.lineWidth = 14
  c.beginPath()
  c.roundRect(x - w / 2, y - h / 2, w, h, 18)
  c.fill()
  c.stroke()
  strokeLine(c, [[x, y - h / 2], [x, y + h / 2]], '#fff5e4', 10)
  strokeLine(c, [[x - w / 2, y], [x + w / 2, y]], '#fff5e4', 10)
  c.restore()
}

function porthole(c: Ctx, x: number, y: number, r: number, rim = '#ffd66b') {
  dot(c, x, y, r, rim)
  dot(c, x, y, r * 0.72, grad(c, x - r * 0.25, y - r * 0.25, r, '#e1f7ff', '#62bce8'))
  shine(c, x - r * 0.25, y - r * 0.26, r * 0.24, r * 0.14)
}

function sprinkles(c: Ctx, items: [number, number, number, string][]) {
  for (const [x, y, a, color] of items) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.fillStyle = color
    c.beginPath()
    c.roundRect(-18, -7, 36, 14, 7)
    c.fill()
    c.restore()
  }
}

// Cartoon interiors aligned to each of the 52 outlines in src/levels.ts.
export const outlineArt: ((c: Ctx) => void)[] = [
  // 0 circle: colorful beach ball
  (c) => {
    fillBase(c, '#fff6df')
    const sectors: [number, number, string][] = [
      [-1.05, -0.05, '#ff7d8a'],
      [0.05, 1.05, '#ffd76b'],
      [1.15, 2.15, '#72c8f5'],
      [2.25, 3.25, '#8de0a8'],
      [3.35, 4.35, '#c89ef2'],
      [4.45, 5.15, '#ffa66b'],
    ]
    for (const [a, b, color] of sectors) {
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, 360, a, b)
      c.closePath()
      c.fillStyle = color
      c.fill()
    }
    dot(c, 0, 0, 74, grad(c, -20, -20, 80, '#ffffff', '#ffe5b8'))
    shine(c, -110, -135, 95, 46, -0.6, 0.36)
  },
  // 1 oval: striped watermelon
  (c) => {
    fillBase(c, grad(c, -80, -80, 420, '#8fe29a', '#3ea35f'))
    for (const x of [-240, -120, 0, 120, 240]) {
      c.save()
      c.strokeStyle = '#257042'
      c.lineWidth = 34
      c.lineCap = 'round'
      c.beginPath()
      for (let y = -260; y <= 260; y += 26) {
        const px = x + Math.sin(y * 0.045) * 18
        if (y === -260) c.moveTo(px, y)
        else c.lineTo(px, y)
      }
      c.stroke()
      c.restore()
    }
    shine(c, -95, -110, 125, 34, -0.18, 0.34)
  },
  // 2 triangle: watermelon slice
  (c) => {
    fillBase(c, grad(c, -40, -80, 440, '#ff8694', '#e84860'))
    c.fillStyle = '#fff5dc'
    c.fillRect(-420, 196, 840, 34)
    c.fillStyle = '#4cb86c'
    c.fillRect(-420, 226, 840, 95)
    for (const [x, y, a] of [
      [0, -120, 0],
      [-75, -10, -0.25],
      [75, -10, 0.25],
      [-145, 110, -0.35],
      [0, 105, 0],
      [145, 110, 0.35],
    ])
      oval(c, x, y, 14, 24, '#462c28', a)
    shine(c, -45, -170, 32, 65, 0.35, 0.25)
  },
  // 3 square: wrapped gift box
  (c) => {
    fillBase(c, grad(c, -90, -90, 440, '#9bd8ff', '#5baee8'))
    for (let y = -240; y <= 240; y += 110)
      for (let x = -240; x <= 240; x += 110) dot(c, x + ((y / 110) % 2 ? 55 : 0), y, 14, 'rgba(255,255,255,0.28)')
    c.fillStyle = '#ff6b86'
    c.fillRect(-420, -48, 840, 96)
    c.fillRect(-48, -420, 96, 840)
    c.fillStyle = '#ff9cb0'
    c.fillRect(-420, -48, 840, 18)
    c.fillRect(-48, -420, 18, 840)
    oval(c, -72, -40, 74, 46, '#ff859d', -0.4)
    oval(c, 72, -40, 74, 46, '#ff859d', 0.4)
    dot(c, 0, 0, 42, '#ff5274')
    shine(c, -12, -14, 16, 10)
  },
  // 4 heart: rosy smiling heart
  (c) => {
    fillBase(c, grad(c, -110, -130, 460, '#ff98ae', '#e8476e'))
    shine(c, -165, -145, 76, 38, -0.65, 0.4)
    shine(c, 160, -155, 42, 22, 0.65, 0.24)
    face(c, 0, 10, 0.95)
  },
  // 5 star: glowing smiling star
  (c) => {
    fillBase(c, grad(c, -40, -110, 420, '#fff099', '#f7b232'))
    shine(c, -55, -145, 58, 28, -0.5, 0.45)
    face(c, 0, 18, 0.82)
  },
  // 6 cloud: fluffy smiling cloud
  (c) => {
    fillBase(c, vgrad(c, -280, 210, '#ffffff', '#cde9ff'))
    oval(c, -145, -10, 120, 95, 'rgba(255,255,255,0.65)')
    oval(c, -20, -110, 130, 105, 'rgba(255,255,255,0.7)')
    oval(c, 180, 15, 110, 90, 'rgba(255,255,255,0.55)')
    face(c, 15, 48, 0.82)
  },
  // 7 apple: shiny red apple with stem and green leaf
  (c) => {
    fillBase(c, grad(c, -90, -70, 420, '#ff8b85', '#dc3a46'))
    // green leaf area at upper-left of outline[7]
    fillPoly(c, [[-230, -370], [-20, -370], [-20, -200], [-230, -230]], grad(c, -140, -300, 160, '#a6ea8a', '#4ea857'))
    strokeLine(c, [[-175, -325], [-55, -260]], '#3d8b46', 10)
    // brown stem
    strokeLine(c, [[-12, -160], [-36, -260]], '#8c5a3c', 28)
    shine(c, -155, -35, 46, 98, 0.2, 0.36)
    face(c, 5, 72, 0.85)
  },
  // 8 fish: bright tropical fish facing right
  (c) => {
    fillBase(c, grad(c, 90, -70, 430, '#ffbd69', '#f06a3e'))
    // tail fin on left
    fillPoly(c, [[-400, -260], [-185, -110], [-185, 110], [-400, 260]], grad(c, -290, 0, 220, '#ffd46b', '#f28738'))
    // white & coral stripes across body
    for (const x of [-95, 18]) {
      c.save()
      c.strokeStyle = 'rgba(255,250,238,0.88)'
      c.lineWidth = 42
      c.beginPath()
      c.arc(x - 140, 0, 180, -0.75, 0.75)
      c.stroke()
      c.restore()
    }
    // little fin
    oval(c, 45, 70, 52, 30, '#ffd06b', 0.45)
    eye(c, 188, -32, 26)
    cheek(c, 198, 22, 24, 15)
    smile(c, 265, 25, 34, 9)
    shine(c, 90, -115, 78, 24, 0.15, 0.34)
  },
  // 9 flower: cheerful daisy
  (c) => {
    fillBase(c, grad(c, -60, -80, 400, '#ffb8cf', '#eb6f9b'))
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      oval(c, Math.sin(a) * 195, -Math.cos(a) * 195, 58, 108, 'rgba(255,235,244,0.45)', a)
    }
    dot(c, 0, 0, 145, grad(c, -35, -40, 165, '#fff08a', '#f7b236'))
    face(c, 0, 10, 0.68)
  },
  // 10 butterfly: vibrant patterned butterfly
  (c) => {
    fillBase(c, grad(c, 0, -120, 440, '#c9a6ff', '#8762d9'))
    for (const s of [-1, 1]) {
      oval(c, s * 205, -135, 115, 95, '#ff9ec2', s * -0.3)
      dot(c, s * 225, -155, 48, '#ffe27a')
      oval(c, s * 175, 145, 86, 72, '#8be0ff', s * 0.35)
      dot(c, s * 185, 165, 36, '#fff3a8')
    }
    oval(c, 0, 18, 42, 130, '#5a3d6e')
    dot(c, 0, -90, 38, '#5a3d6e')
    eye(c, -14, -95, 9)
    eye(c, 14, -95, 9)
  },
  // 11 bunny: cute bunny head
  (c) => {
    fillBase(c, grad(c, -60, -40, 420, '#fffdf9', '#ebd9c8'))
    // inner pink ears
    for (const s of [-1, 1]) {
      oval(c, s * 145, -220, 42, 105, '#ffafc2', s * 0.14)
    }
    eye(c, -86, 60, 24)
    eye(c, 86, 60, 24)
    cheek(c, -148, 115, 34, 20)
    cheek(c, 148, 115, 34, 20)
    oval(c, 0, 112, 26, 18, '#ff85a2')
    smile(c, -22, 134, 24, 9)
    smile(c, 22, 134, 24, 9)
  },
  // 12 diamond: sparkling blue gem
  (c) => {
    fillBase(c, grad(c, -70, -120, 460, '#b5f0ff', '#48a9e6'))
    fillPoly(c, [[0, -360], [160, 0], [0, 360], [-160, 0]], 'rgba(255,255,255,0.24)')
    fillPoly(c, [[0, -360], [160, 0], [-160, 0]], 'rgba(255,255,255,0.28)')
    strokeLine(c, [[-320, 0], [320, 0]], 'rgba(255,255,255,0.55)', 10)
    strokeLine(c, [[0, -360], [160, 0], [0, 360], [-160, 0]], 'rgba(255,255,255,0.55)', 10, true)
    starShape(c, -85, -105, 34, 12, '#ffffff')
    starShape(c, 95, 85, 22, 8, 'rgba(255,255,255,0.8)')
  },
  // 13 hexagon: golden honeycomb
  (c) => {
    fillBase(c, grad(c, -60, -80, 400, '#ffe885', '#f2a92c'))
    const hex = (cx: number, cy: number, r: number) => {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (i * tau) / 6
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
      })
      fillPoly(c, pts, 'rgba(255,244,190,0.45)')
      strokeLine(c, pts, '#d9851a', 12, true)
    }
    hex(0, 0, 88)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + Math.PI / 6
      hex(Math.cos(a) * 162, Math.sin(a) * 162, 84)
    }
    shine(c, -95, -160, 80, 30, -0.3, 0.35)
  },
  // 14 crescent moon: sleepy golden moon
  (c) => {
    fillBase(c, grad(c, -120, -120, 460, '#fff4a8', '#f5b83d'))
    dot(c, -110, -135, 32, 'rgba(227,154,28,0.25)')
    dot(c, -145, 75, 42, 'rgba(227,154,28,0.22)')
    dot(c, -55, 195, 24, 'rgba(227,154,28,0.22)')
    // sleepy happy eye
    smile(c, -85, -20, 28, 11, '#5a3f28')
    cheek(c, -95, 38, 28, 17)
    shine(c, -155, -70, 26, 72, 0.25, 0.35)
  },
  // 15 house: cozy cottage
  (c) => {
    fillBase(c, vgrad(c, -20, 320, '#fff2d1', '#f5d8a8'))
    // roof
    fillPoly(c, [[-400, -10], [0, -390], [400, -10]], grad(c, 0, -240, 380, '#ff8678', '#d94848'))
    // roof scallops
    for (let x = -220; x <= 220; x += 88) dot(c, x, -42, 34, 'rgba(255,255,255,0.16)')
    // door
    c.fillStyle = '#a86942'
    c.beginPath()
    c.roundRect(-145, 95, 118, 225, [56, 56, 0, 0])
    c.fill()
    dot(c, -52, 205, 12, '#ffd76b')
    // window
    windowPane(c, 112, 130, 122, 122)
    // attic round window
    porthole(c, 0, -130, 48, '#fff2d1')
  },
  // 16 crown: royal jeweled crown
  (c) => {
    fillBase(c, vgrad(c, -300, 280, '#ffe97d', '#e8a224'))
    c.fillStyle = '#c84b6b'
    c.fillRect(-400, 160, 800, 120)
    c.fillStyle = '#ffd55e'
    c.fillRect(-400, 145, 800, 30)
    // gems
    dot(c, 0, 25, 44, '#ff597b')
    dot(c, -180, 48, 34, '#5ec4f2')
    dot(c, 180, 48, 34, '#5ec4f2')
    for (const x of [-180, -90, 0, 90, 180]) dot(c, x, 218, 20, '#fff2a6')
    shine(c, -14, 10, 16, 10)
    shine(c, -190, 36, 12, 8)
    shine(c, 170, 36, 12, 8)
  },
  // 17 bell: golden holiday bell
  (c) => {
    fillBase(c, grad(c, -90, -140, 460, '#fff199', '#e59f24'))
    // clapper
    c.fillStyle = '#c4751b'
    c.fillRect(-130, 224, 260, 140)
    dot(c, 0, 285, 58, grad(c, -18, 265, 65, '#ffcb6b', '#b86a18'))
    // decorative red band
    c.fillStyle = '#ef5d72'
    c.fillRect(-400, 142, 800, 48)
    shine(c, -110, -75, 36, 125, 0.24, 0.42)
  },
  // 18 pine tree: decorated evergreen
  (c) => {
    fillBase(c, grad(c, -60, -150, 460, '#78db8b', '#2f9454'))
    // brown trunk
    c.fillStyle = '#9b6440'
    c.fillRect(-125, 196, 250, 170)
    // garlands
    strokeLine(c, [[-145, -90], [0, -55], [145, -90]], '#ffe57a', 14)
    strokeLine(c, [[-230, 75], [0, 120], [230, 75]], '#ffe57a', 14)
    // ornaments
    for (const [x, y, color] of [
      [0, -210, '#ff6b86'],
      [-85, -95, '#6ecbf5'],
      [90, -85, '#ffd75e'],
      [-155, 85, '#ff7d95'],
      [0, 50, '#c89ef2'],
      [155, 95, '#6ecbf5'],
      [-65, 145, '#ffd75e'],
      [85, 150, '#ff6b86'],
    ] as [number, number, string][]) {
      dot(c, x, y, 26, color)
      shine(c, x - 8, y - 9, 9, 6)
    }
  },
  // 19 mushroom: red spotted toadstool
  (c) => {
    fillBase(c, vgrad(c, 35, 340, '#fff7e6', '#ebd5b3'))
    // cap
    fillPoly(c, [[-400, -370], [400, -370], [400, 60], [-400, 60]], grad(c, -90, -190, 430, '#ff7e75', '#d93842'))
    // white spots on cap
    for (const [x, y, rx, ry] of [
      [-190, -110, 54, 46],
      [-20, -205, 62, 48],
      [175, -135, 56, 48],
      [255, -20, 38, 32],
      [-265, -15, 36, 30],
      [60, -55, 42, 34],
    ])
      oval(c, x, y, rx, ry, '#fff8eb')
    face(c, 0, 175, 0.65)
  },
  // 20 ice cream cone: strawberry scoop on waffle cone
  (c) => {
    // waffle cone
    fillBase(c, grad(c, -40, 120, 360, '#f7ca7e', '#d69545'))
    c.save()
    c.strokeStyle = 'rgba(168,104,35,0.4)'
    c.lineWidth = 10
    for (let i = -300; i <= 360; i += 52) {
      c.beginPath()
      c.moveTo(i, -60)
      c.lineTo(i - 260, 380)
      c.moveTo(i, -60)
      c.lineTo(i + 260, 380)
      c.stroke()
    }
    c.restore()
    // strawberry scoop
    fillPoly(c, [[-340, -380], [340, -380], [340, -30], [-340, -30]], grad(c, -80, -230, 360, '#ffb8cf', '#f06c9b'))
    sprinkles(c, [
      [-125, -210, 0.5, '#ffe36e'],
      [35, -245, -0.4, '#7be0ff'],
      [135, -175, 0.9, '#95e8a6'],
      [-45, -135, -0.7, '#ffffff'],
      [85, -105, 0.3, '#ffe36e'],
      [-165, -125, -0.2, '#7be0ff'],
    ])
    shine(c, -115, -245, 55, 24, -0.45, 0.38)
  },
  // 21 cupcake: frosted cupcake with cherry
  (c) => {
    // fluted wrapper
    fillBase(c, vgrad(c, 0, 320, '#85d4f5', '#51a9d9'))
    for (let x = -180; x <= 180; x += 60) strokeLine(c, [[x * 1.15, 0], [x * 0.92, 330]], 'rgba(255,255,255,0.42)', 14)
    // pink frosting top
    fillPoly(c, [[-380, -380], [380, -380], [380, 20], [-380, 20]], grad(c, -60, -180, 380, '#ffd1e3', '#f582ae'))
    // swirl creases
    strokeLine(c, [[-175, -110], [0, -70], [175, -110]], 'rgba(217,84,136,0.28)', 14)
    // cherry on top
    dot(c, 0, -280, 48, grad(c, -14, -295, 55, '#ff7a8a', '#d62f48'))
    shine(c, -16, -294, 15, 10)
    sprinkles(c, [
      [-170, -85, 0.4, '#ffe36e'],
      [-55, -145, -0.5, '#7ee0ff'],
      [85, -140, 0.6, '#9be8a4'],
      [195, -75, -0.3, '#ffe36e'],
      [0, -45, 0.2, '#ffffff'],
    ])
  },
  // 22 t-shirt: striped shirt with star emblem
  (c) => {
    fillBase(c, vgrad(c, -300, 320, '#8ad9c5', '#50b59c'))
    // horizontal stripes
    for (const y of [-110, 20, 150, 270]) {
      c.fillStyle = 'rgba(255,255,255,0.25)'
      c.fillRect(-400, y, 800, 42)
    }
    // neckline trim
    c.save()
    c.strokeStyle = '#fff5dc'
    c.lineWidth = 28
    c.beginPath()
    c.arc(0, -300, 125, 0.15 * Math.PI, 0.85 * Math.PI)
    c.stroke()
    c.restore()
    starShape(c, 0, 55, 88, 38, '#ffe26a')
  },
  // 23 mitten: cozy winter mitten with snowflake
  (c) => {
    fillBase(c, grad(c, -90, -120, 460, '#ff9885', '#de5252'))
    // fluffy cuff
    c.fillStyle = '#fff7eb'
    c.fillRect(-350, 185, 700, 175)
    for (let x = -220; x <= 140; x += 72) dot(c, x, 195, 44, '#fff7eb')
    // snowflake
    const cx = -55, cy = -75
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      strokeLine(c, [[cx, cy], [cx + Math.cos(a) * 78, cy + Math.sin(a) * 78]], '#fff7eb', 14)
    }
    dot(c, cx, cy, 18, '#fff7eb')
  },
  // 24 car: red toy hatchback
  (c) => {
    fillBase(c, grad(c, -60, -90, 450, '#ff8d7a', '#e04848'))
    // cabin windows
    fillPoly(c, [[-170, -190], [-15, -190], [-15, -70], [-200, -70]], '#bfeaff')
    fillPoly(c, [[15, -190], [140, -190], [175, -70], [15, -70]], '#bfeaff')
    // headlights & stripe
    c.fillStyle = '#ffe580'
    c.fillRect(-400, 28, 800, 28)
    oval(c, 330, 15, 32, 42, '#fff099')
    oval(c, -330, 15, 24, 38, '#ff5c6c')
    // wheels
    for (const x of [-178, 178]) {
      dot(c, x, 188, 78, '#4a4347')
      dot(c, x, 188, 40, '#e8e0d5')
      dot(c, x, 188, 14, '#7d7378')
    }
  },
  // 25 rocket: space rocket with porthole
  (c) => {
    fillBase(c, grad(c, -50, -40, 420, '#ffffff', '#dce8f5'))
    // red nosecone
    c.fillStyle = '#f25c6b'
    c.fillRect(-350, -400, 700, 220)
    // red side fins
    fillPoly(c, [[-360, 80], [-135, 80], [-135, 360], [-360, 360]], '#f25c6b')
    fillPoly(c, [[135, 80], [360, 80], [360, 360], [135, 360]], '#f25c6b')
    // thruster orange flame
    c.fillStyle = '#ff9f43'
    c.fillRect(-130, 255, 260, 110)
    // porthole
    porthole(c, 0, -45, 76, '#f25c6b')
    // lower stripe
    c.fillStyle = '#6ec2f5'
    c.fillRect(-145, 130, 290, 34)
  },
  // 26 airplane: cheerful sky plane
  (c) => {
    fillBase(c, grad(c, -40, -120, 460, '#9be0ff', '#4ea7e3'))
    // red wing stripes & tail accent
    c.fillStyle = '#ff7085'
    c.fillRect(-370, 5, 740, 36)
    c.fillRect(-230, 280, 460, 32)
    // cockpit glass
    oval(c, 0, -210, 54, 72, grad(c, -15, -230, 75, '#ffffff', '#4384b8'))
    // fuselage highlight
    shine(c, -18, 20, 22, 130, 0, 0.32)
  },
  // 27 cat: cute ginger tabby cat face
  (c) => {
    fillBase(c, grad(c, -60, -40, 420, '#ffd485', '#f09c46'))
    // inner pink ears
    fillPoly(c, [[-145, -185], [-245, -295], [-265, -145]], '#ffafc2')
    fillPoly(c, [[145, -185], [245, -295], [265, -145]], '#ffafc2')
    // forehead tabby stripes
    for (const x of [-45, 0, 45]) strokeLine(c, [[x, -195], [x * 0.7, -110]], '#d67829', 16)
    eye(c, -108, 12, 26)
    eye(c, 108, 12, 26)
    cheek(c, -168, 75, 34, 20)
    cheek(c, 168, 75, 34, 20)
    // nose & whiskers
    fillPoly(c, [[-26, 58], [26, 58], [0, 86]], '#ff7e9c')
    smile(c, -26, 98, 28, 9)
    smile(c, 26, 98, 28, 9)
    for (const s of [-1, 1]) {
      strokeLine(c, [[s * 125, 58], [s * 245, 38]], '#7d4d2a', 9)
      strokeLine(c, [[s * 128, 92], [s * 250, 98]], '#7d4d2a', 9)
    }
  },
  // 28 bear: warm teddy bear face
  (c) => {
    fillBase(c, grad(c, -60, -60, 420, '#d99e6c', '#a3683e'))
    // inner round ears
    dot(c, -225, -235, 62, '#f5d2ab')
    dot(c, 225, -235, 62, '#f5d2ab')
    // muzzle
    oval(c, 0, 118, 115, 88, '#fae2c3')
    eye(c, -102, 5, 25)
    eye(c, 102, 5, 25)
    cheek(c, -168, 68, 34, 20)
    cheek(c, 168, 68, 34, 20)
    oval(c, 0, 82, 34, 24, '#4a3022')
    smile(c, -24, 122, 26, 9)
    smile(c, 24, 122, 26, 9)
  },
  // 29 duck: cheerful rubber ducky
  (c) => {
    fillBase(c, grad(c, -40, -100, 440, '#fff285', '#f5bf32'))
    // orange beak on right
    fillPoly(c, [[232, -185], [390, -185], [390, -55], [232, -55]], grad(c, 280, -120, 120, '#ffa347', '#e86f2c'))
    // wing
    oval(c, -45, 130, 125, 68, '#f0ae26', -0.15)
    oval(c, -55, 120, 110, 56, '#ffde59', -0.15)
    eye(c, 152, -172, 24)
    cheek(c, 145, -118, 28, 16)
    shine(c, 65, -245, 55, 22, -0.35, 0.4)
  },
  // 30 whale: friendly blue whale
  (c) => {
    fillBase(c, grad(c, -120, -100, 450, '#85d6ff', '#3f95d6'))
    // cream belly
    oval(c, -95, 200, 265, 105, '#e8f7ff')
    for (let x = -230; x <= 60; x += 58) strokeLine(c, [[x, 150], [x - 15, 240]], 'rgba(63,149,214,0.28)', 8)
    eye(c, -205, 15, 25)
    cheek(c, -165, 68, 28, 16)
    smile(c, -255, 85, 42, 10)
    shine(c, -155, -135, 95, 34, -0.35, 0.34)
  },
  // 31 turtle: friendly green turtle
  (c) => {
    fillBase(c, grad(c, 90, -40, 420, '#9be897', '#54b565'))
    // patterned shell dome
    oval(c, -55, -55, 215, 175, grad(c, -95, -125, 230, '#6dc97c', '#35854d'))
    for (const [x, y, rx, ry] of [
      [-55, -105, 68, 52],
      [-165, -25, 56, 48],
      [55, -25, 56, 48],
      [-55, 25, 64, 44],
    ])
      oval(c, x, y, rx, ry, 'rgba(255,240,165,0.34)')
    // head details
    eye(c, 278, -98, 22)
    cheek(c, 272, -52, 22, 14)
    smile(c, 310, -45, 24, 8)
  },
  // 32 pentagon: ruby jewel
  (c) => {
    fillBase(c, grad(c, -60, -120, 440, '#ff9eb8', '#d94575'))
    const inner = [
      [0, -185],
      [175, -55],
      [110, 155],
      [-110, 155],
      [-175, -55],
    ]
    fillPoly(c, inner, 'rgba(255,255,255,0.25)')
    strokeLine(c, inner, 'rgba(255,255,255,0.55)', 10, true)
    for (const [x, y] of inner) strokeLine(c, [[x, y], [x * 2, y * 2]], 'rgba(255,255,255,0.45)', 10)
    starShape(c, -65, -75, 32, 12, '#ffffff')
  },
  // 33 plus: bright care badge with heart
  (c) => {
    fillBase(c, grad(c, -80, -80, 440, '#ff9aa8', '#e6556f'))
    dot(c, 0, 0, 118, '#fff7ed')
    // mini heart in center
    c.save()
    c.scale(0.24, 0.24)
    poly(c, outlines[4])
    c.fillStyle = '#ff6382'
    c.fill()
    c.restore()
    shine(c, -35, -245, 45, 22, 0, 0.32)
  },
  // 34 arrow: sunny direction arrow
  (c) => {
    fillBase(c, grad(c, -80, -80, 460, '#ffd970', '#f08c3a'))
    for (const x of [-250, -150, -50]) strokeLine(c, [[x, -55], [x + 48, 0], [x, 55]], 'rgba(255,255,255,0.5)', 20)
    shine(c, 95, -90, 95, 24, 0.55, 0.34)
  },
  // 35 lightning bolt: electric gold bolt
  (c) => {
    fillBase(c, vgrad(c, -350, 350, '#fff599', '#f79f24'))
    fillPoly(c, [[-65, -320], [55, -320], [-45, -35], [140, -35], [-45, 260], [-5, 35], [-165, 35]], 'rgba(255,255,255,0.34)')
  },
  // 36 raindrop: happy sparkling water drop
  (c) => {
    fillBase(c, grad(c, -70, -40, 420, '#b3edff', '#45a6e6'))
    shine(c, -105, 35, 38, 86, 0.28, 0.44)
    face(c, 0, 105, 0.8)
  },
  // 37 cactus: cheerful desert cactus with pink bloom
  (c) => {
    fillBase(c, grad(c, -60, -80, 440, '#8fe388', '#409e55'))
    for (const x of [-36, 0, 36]) strokeLine(c, [[x, -290], [x, 310]], 'rgba(35,105,52,0.3)', 10)
    strokeLine(c, [[-275, -200], [-275, -20]], 'rgba(35,105,52,0.3)', 10)
    strokeLine(c, [[275, -130], [275, 45]], 'rgba(35,105,52,0.3)', 10)
    // pink flower on top
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5
      dot(c, Math.cos(a) * 32, -290 + Math.sin(a) * 26, 26, '#ff8eb0')
    }
    dot(c, 0, -290, 20, '#ffe36e')
    face(c, 0, -90, 0.52)
  },
  // 38 snowman: cozy snowman with top hat & scarf
  (c) => {
    fillBase(c, grad(c, -60, 40, 440, '#ffffff', '#d2e9fa'))
    // top hat
    c.fillStyle = '#474354'
    c.fillRect(-230, -380, 460, 152)
    c.fillStyle = '#ef5b72'
    c.fillRect(-160, -262, 320, 34)
    // face
    eye(c, -48, -142, 16)
    eye(c, 48, -142, 16)
    fillPoly(c, [[0, -124], [85, -105], [0, -86]], '#ff8c3a')
    cheek(c, -86, -100, 22, 13)
    cheek(c, 86, -100, 22, 13)
    // red scarf
    c.fillStyle = '#ef5b72'
    c.fillRect(-155, -45, 310, 44)
    fillPoly(c, [[35, -15], [105, -15], [125, 110], [55, 110]], '#ef5b72')
    // buttons
    for (const y of [85, 170, 255]) dot(c, 0, y, 20, '#474354')
  },
  // 39 ghost: cute friendly ghost
  (c) => {
    fillBase(c, vgrad(c, -350, 340, '#ffffff', '#dfd8fa'))
    eye(c, -85, -65, 30)
    eye(c, 85, -65, 30)
    cheek(c, -150, 5, 34, 20)
    cheek(c, 150, 5, 34, 20)
    oval(c, 0, 28, 34, 42, '#5c4b6e')
    oval(c, 0, 44, 22, 18, '#ff8ea8')
  },
  // 40 gingerbread man: frosted cookie
  (c) => {
    fillBase(c, grad(c, -60, -80, 450, '#d99559', '#a66332'))
    // white icing cuffs
    strokeLine(c, [[-260, -110], [-250, -5]], '#fff7ed', 20)
    strokeLine(c, [[260, -110], [250, -5]], '#fff7ed', 20)
    strokeLine(c, [[-190, 255], [-95, 290]], '#fff7ed', 20)
    strokeLine(c, [[190, 255], [95, 290]], '#fff7ed', 20)
    // face
    eye(c, -45, -255, 16)
    eye(c, 45, -255, 16)
    cheek(c, -78, -225, 18, 11)
    cheek(c, 78, -225, 18, 11)
    smile(c, 0, -228, 28, 9, '#fff7ed')
    // gumdrop buttons & bowtie
    fillPoly(c, [[-56, -122], [-56, -62], [0, -92]], '#ff4d6d')
    fillPoly(c, [[56, -122], [56, -62], [0, -92]], '#ff4d6d')
    dot(c, 0, -92, 16, '#ff758f')
    dot(c, 0, 10, 26, '#62d48f')
    dot(c, 0, 95, 26, '#ff6382')
  },
  // 41 popsicle: striped fruit pop on wooden stick
  (c) => {
    // wooden stick
    fillBase(c, vgrad(c, 115, 350, '#f2c88b', '#d49d5d'))
    // colorful pop layers
    c.fillStyle = '#ffe26b'
    c.fillRect(-260, -20, 520, 155)
    c.fillStyle = '#ff9c6e'
    c.fillRect(-260, -175, 520, 158)
    c.fillStyle = '#ff6b8b'
    c.fillRect(-260, -370, 520, 198)
    // vertical grooves
    for (const x of [-82, 82]) strokeLine(c, [[x, -230], [x, 65]], 'rgba(255,255,255,0.34)', 24)
    shine(c, -125, -250, 26, 60, 0.25, 0.35)
  },
  // 42 boot: cozy red holiday stocking
  (c) => {
    fillBase(c, grad(c, -100, -50, 460, '#ff7d82', '#d63e4f'))
    // fluffy white cuff
    c.fillStyle = '#fff8ee'
    c.fillRect(-310, -360, 360, 130)
    // heel & toe patches
    dot(c, -220, 235, 92, '#ffe5a3')
    dot(c, 225, 185, 98, '#ffe5a3')
    // decorative dots
    for (const [x, y] of [[-130, -105], [-55, -20], [-145, 70], [45, 155]]) dot(c, x, y, 22, '#fff5e0')
  },
  // 43 bone: creamy dog bone with red ribbon
  (c) => {
    fillBase(c, grad(c, -80, -70, 440, '#fffdf5', '#ead8be'))
    shine(c, -95, -52, 105, 22, 0, 0.5)
    // red ribbon in center
    c.fillStyle = '#ff6b86'
    c.fillRect(-28, -110, 56, 220)
    oval(c, -56, -24, 48, 30, '#ff859d', -0.35)
    oval(c, 56, -24, 48, 30, '#ff859d', 0.35)
    dot(c, 0, 0, 26, '#e64968')
  },
  // 44 shield: royal blue & gold shield
  (c) => {
    fillBase(c, grad(c, -70, -100, 460, '#6bb8f5', '#3272bd'))
    fillPoly(c, [[0, -360], [360, -360], [360, 360], [0, 360]], 'rgba(255,255,255,0.12)')
    starShape(c, 0, -25, 138, 60, '#ffe066')
    shine(c, -115, -185, 68, 26, -0.45, 0.3)
  },
  // 45 sailboat: red-and-white striped sail & wooden hull
  (c) => {
    // hull
    fillBase(c, vgrad(c, 95, 310, '#cf7d4a', '#99532b'))
    // sail
    c.fillStyle = '#fffaf0'
    c.fillRect(-380, -380, 760, 475)
    for (const y of [-210, -80, 25]) {
      c.fillStyle = '#ff6b7a'
      c.fillRect(-380, y, 760, 54)
    }
    // mast
    c.fillStyle = '#8a5230'
    c.fillRect(-75, -360, 28, 470)
    // hull portholes
    for (const x of [-125, 0, 125]) porthole(c, x, 198, 36, '#ffe082')
  },
  // 46 submarine: cheerful yellow submarine
  (c) => {
    fillBase(c, grad(c, -60, -60, 440, '#ffe86b', '#f0a626'))
    // red nose & tail stripes
    c.fillStyle = '#f25c6b'
    c.fillRect(-380, -120, 125, 350)
    c.fillRect(285, -120, 110, 350)
    c.fillRect(-90, -290, 190, 62)
    // 3 portholes
    for (const x of [-115, 20, 155]) porthole(c, x, 55, 50, '#f25c6b')
    shine(c, 65, -45, 110, 24, 0, 0.35)
  },
  // 47 dinosaur: friendly spotted brontosaurus
  (c) => {
    fillBase(c, grad(c, -40, -100, 460, '#8fe39c', '#45a862'))
    // soft yellow belly
    oval(c, -5, 155, 175, 78, '#dcf7b5')
    // spots along back
    for (const [x, y, r] of [
      [-125, 25, 36],
      [-30, -5, 42],
      [60, 35, 32],
      [-215, 110, 26],
      [148, -110, 24],
    ])
      dot(c, x, y, r, '#ffe26a')
    // head details (top right)
    eye(c, 242, -278, 22)
    cheek(c, 248, -238, 22, 13)
    smile(c, 292, -232, 28, 8)
  },
  // 48 elephant: friendly pastel blue elephant
  (c) => {
    fillBase(c, grad(c, -60, -100, 460, '#a8daf5', '#68a6d6'))
    // big cute ear
    oval(c, -10, -48, 112, 128, '#8ec7eb', -0.15)
    oval(c, -18, -42, 74, 92, '#f5bfd0', -0.15)
    // trunk lines
    for (const y of [-15, 35, 85]) strokeLine(c, [[285, y], [345, y - 10]], 'rgba(65,118,168,0.35)', 10)
    // toenails
    for (const x of [-195, -145, 65, 115]) dot(c, x, 275, 22, '#f2f7fc')
    eye(c, 165, -118, 22)
    cheek(c, 155, -72, 24, 14)
  },
  // 49 octopus: cheerful purple octopus
  (c) => {
    fillBase(c, grad(c, -60, -120, 460, '#d9a3ff', '#985ed9'))
    // suction cups on tentacles
    for (const s of [-1, 1]) {
      for (const [x, y] of [[245, 175], [295, 200], [120, 255], [135, 305]])
        dot(c, s * x, y, 22, '#f5c7e8')
    }
    shine(c, -95, -220, 54, 28, -0.45, 0.35)
    face(c, 0, -125, 0.92)
  },
  // 50 penguin: cute penguin with belly & beak
  (c) => {
    fillBase(c, grad(c, -60, -120, 460, '#5a6e8c', '#33425c'))
    // white belly
    oval(c, 0, 95, 142, 188, '#fffcf5')
    // orange feet
    oval(c, -115, 305, 64, 34, '#ff9843')
    oval(c, 115, 305, 64, 34, '#ff9843')
    // face
    dot(c, -60, -210, 44, '#fffcf5')
    dot(c, 60, -210, 44, '#fffcf5')
    eye(c, -56, -212, 20)
    eye(c, 56, -212, 20)
    cheek(c, -108, -172, 24, 14)
    cheek(c, 108, -172, 24, 14)
    fillPoly(c, [[-44, -182], [44, -182], [0, -128]], '#ff9843')
  },
  // 51 bat: cute lilac bat
  (c) => {
    fillBase(c, grad(c, 0, -100, 460, '#9e7bd6', '#5e4294'))
    // wing ribs
    for (const s of [-1, 1]) {
      strokeLine(c, [[s * 125, -90], [s * 245, 25]], 'rgba(255,255,255,0.22)', 12)
      strokeLine(c, [[s * 115, -45], [s * 190, 165]], 'rgba(255,255,255,0.22)', 12)
      fillPoly(c, [[s * 60, -165], [s * 102, -260], [s * 118, -155]], '#ffafc8')
    }
    // fluffy belly & cute face
    oval(c, 0, 68, 95, 115, '#b898eb')
    eye(c, -50, -52, 22)
    eye(c, 50, -52, 22)
    cheek(c, -92, -12, 24, 14)
    cheek(c, 92, -12, 24, 14)
    smile(c, 0, -12, 32, 9, '#3b2554')
    fillPoly(c, [[-24, 6], [-10, 6], [-17, 26]], '#ffffff')
    fillPoly(c, [[24, 6], [10, 6], [17, 26]], '#ffffff')
  },
  // 52 pear: juicy green-gold pear with stem
  (c) => {
    fillBase(c, grad(c, -65, -40, 440, '#d8f285', '#7bc44c'))
    c.fillStyle = '#8c5a3c'
    c.fillRect(-65, -370, 130, 118)
    shine(c, -110, 75, 42, 92, 0.25, 0.36)
    face(c, 0, 130, 0.8)
  },
  // 53 banana: sunny curved banana
  (c) => {
    fillBase(c, grad(c, 60, 40, 460, '#fff38a', '#f2b82e'))
    c.fillStyle = '#8a5d3b'
    c.fillRect(140, -350, 175, 90)
    dot(c, -285, 195, 32, '#8a5d3b')
    shine(c, 105, 95, 38, 120, 0.65, 0.4)
    face(c, 45, 195, 0.65)
  },
  // 54 strawberry: sweet berry with leafy crown & seeds
  (c) => {
    fillBase(c, grad(c, -70, -40, 440, '#ff7d8e', '#d9324e'))
    c.fillStyle = '#52b862'
    c.fillRect(-320, -365, 640, 185)
    for (const [x, y] of [
      [-135, -35], [0, -55], [135, -35],
      [-155, 65], [-55, 55], [55, 55], [155, 65],
      [-85, 165], [0, 175], [85, 165], [0, 265],
    ])
      oval(c, x, y, 10, 18, '#ffe685')
    shine(c, -125, 10, 32, 72, 0.2, 0.3)
  },
  // 55 pineapple: golden checkered pineapple with green crown
  (c) => {
    fillBase(c, grad(c, -60, 20, 420, '#ffe875', '#f2a229'))
    c.strokeStyle = 'rgba(196,115,20,0.42)'
    c.lineWidth = 12
    for (let i = -340; i <= 340; i += 74) {
      strokeLine(c, [[i, -180], [i + 280, 360]], 'rgba(196,115,20,0.42)', 12)
      strokeLine(c, [[i, -180], [i - 280, 360]], 'rgba(196,115,20,0.42)', 12)
    }
    c.fillStyle = '#4fb864'
    c.fillRect(-260, -380, 520, 210)
    face(c, 0, 105, 0.8)
  },
  // 56 carrot: crisp orange carrot with leafy top
  (c) => {
    fillBase(c, grad(c, -50, 0, 440, '#ffa952', '#e86825'))
    c.fillStyle = '#52b862'
    c.fillRect(-240, -380, 480, 215)
    for (const [x, y, w] of [[-120, -55, 95], [40, 25, 115], [-95, 115, 85], [15, 195, 75]])
      strokeLine(c, [[x, y], [x + w, y]], 'rgba(176,65,16,0.35)', 14)
    shine(c, -65, 55, 22, 85, 0.12, 0.3)
  },
  // 57 pumpkin: cozy autumn pumpkin
  (c) => {
    fillBase(c, grad(c, -60, -40, 440, '#ffb057', '#e36a24'))
    c.fillStyle = '#5c9e4e'
    c.fillRect(-85, -355, 170, 145)
    for (const s of [-1, 1]) {
      c.save()
      c.strokeStyle = 'rgba(184,74,18,0.35)'
      c.lineWidth = 18
      c.beginPath()
      c.ellipse(s * 125, 40, 115, 260, 0, 0, tau)
      c.stroke()
      c.restore()
    }
    shine(c, -145, -45, 36, 95, 0.25, 0.3)
    face(c, 0, 55, 0.85)
  },
  // 58 corn: sweet yellow corn in green husks
  (c) => {
    fillBase(c, grad(c, -45, -100, 420, '#fff078', '#f0b62b'))
    for (let y = -280; y <= 180; y += 52)
      for (let x = -110; x <= 110; x += 55) oval(c, x + ((y / 52) % 2 ? 25 : 0), y, 20, 16, 'rgba(219,145,18,0.35)')
    // green husks on lower sides
    fillPoly(c, [[-340, -55], [-105, 155], [0, 220], [105, 155], [340, -55], [340, 360], [-340, 360]], grad(c, 0, 140, 340, '#78db84', '#389950'))
    strokeLine(c, [[-210, 65], [-30, 295]], 'rgba(35,105,52,0.3)', 12)
    strokeLine(c, [[210, 65], [30, 295]], 'rgba(35,105,52,0.3)', 12)
  },
  // 59 acorn: woodland acorn with crosshatched cap
  (c) => {
    fillBase(c, grad(c, -60, 90, 380, '#e3aa6b', '#a86938'))
    // dark brown cap
    c.fillStyle = '#7d4a2a'
    c.fillRect(-350, -370, 700, 372)
    for (let i = -320; i <= 320; i += 62) {
      strokeLine(c, [[i, -260], [i + 180, 20]], 'rgba(255,220,175,0.22)', 10)
      strokeLine(c, [[i, -260], [i - 180, 20]], 'rgba(255,220,175,0.22)', 10)
    }
    shine(c, -85, 115, 28, 72, 0.25, 0.34)
    face(c, 0, 145, 0.72)
  },
  // 60 lollipop: rainbow swirl lollipop
  (c) => {
    fillBase(c, vgrad(c, 90, 355, '#fff5e4', '#e0cfb8'))
    dot(c, 0, -125, 275, grad(c, -60, -190, 300, '#ff9ec2', '#eb4b82'))
    c.save()
    c.strokeStyle = '#fff5c2'
    c.lineWidth = 28
    c.lineCap = 'round'
    c.beginPath()
    for (let i = 0; i <= 90; i++) {
      const a = i * 0.22
      const r = i * 2.4
      const x = Math.cos(a) * r
      const y = -125 + Math.sin(a) * r
      if (i) c.lineTo(x, y)
      else c.moveTo(x, y)
    }
    c.stroke()
    c.restore()
    shine(c, -95, -225, 65, 28, -0.5, 0.38)
  },
  // 61 candy: striped wrapped sweet
  (c) => {
    fillBase(c, grad(c, -50, -50, 440, '#ffa3c2', '#e8487d'))
    // wrapper triangles
    fillPoly(c, [[-380, -220], [-165, -75], [-165, 75], [-380, 220]], '#ff78a3')
    fillPoly(c, [[380, -220], [165, -75], [165, 75], [380, 220]], '#ff78a3')
    for (const x of [-95, 0, 95]) {
      c.fillStyle = 'rgba(255,248,238,0.85)'
      c.fillRect(x - 22, -200, 44, 400)
    }
    shine(c, -55, -80, 72, 26, -0.35, 0.42)
  },
  // 62 cake: festive two-tier birthday cake
  (c) => {
    fillBase(c, vgrad(c, -120, 310, '#ffe69e', '#f5c26b'))
    // candle & flame
    c.fillStyle = '#6ecbf5'
    c.fillRect(-65, -245, 130, 145)
    c.fillStyle = '#ff9c38'
    c.fillRect(-65, -380, 130, 140)
    dot(c, 0, -285, 24, '#fff48f')
    // pink frosting drips on both tiers
    c.fillStyle = '#ff99bd'
    c.fillRect(-250, -120, 500, 72)
    for (const x of [-155, -52, 52, 155]) dot(c, x, -48, 36, '#ff99bd')
    c.fillRect(-330, 35, 660, 76)
    for (const x of [-240, -120, 0, 120, 240]) dot(c, x, 112, 42, '#ff99bd')
    // berry stripe
    c.fillStyle = '#ff6b86'
    c.fillRect(-330, 195, 660, 34)
  },
  // 63 honey jar: golden pot of honey
  (c) => {
    fillBase(c, grad(c, -70, 20, 440, '#ffe678', '#e89624'))
    // wooden lid
    c.fillStyle = '#d98f52'
    c.fillRect(-240, -350, 480, 145)
    // cream honey drips
    c.fillStyle = '#fff3b3'
    c.fillRect(-320, -185, 640, 88)
    for (const x of [-165, -45, 75, 185]) oval(c, x, -85, 36, 56, '#fff3b3')
    // label with mini bee stripe
    oval(c, 0, 115, 155, 102, '#fff9eb')
    dot(c, 0, 115, 42, '#ffd44f')
    c.fillStyle = '#5c4033'
    c.fillRect(-14, 73, 28, 84)
    shine(c, -185, 75, 30, 82, 0.15, 0.34)
  },
  // 64 owl: cozy feathered owl
  (c) => {
    fillBase(c, grad(c, -60, -80, 440, '#c48f65', '#875736'))
    // cream feathered belly
    oval(c, 0, 125, 155, 155, '#faebd2')
    for (const [x, y] of [[-55, 85], [55, 85], [0, 135], [-60, 185], [60, 185]])
      smile(c, x, y, 26, 9, '#c48f65')
    // orange feet
    oval(c, -115, 315, 48, 30, '#ff9c3b')
    oval(c, 115, 315, 48, 30, '#ff9c3b')
    // big owl eye discs & beak
    dot(c, -88, -95, 84, '#fff7e8')
    dot(c, 88, -95, 84, '#fff7e8')
    eye(c, -88, -95, 32)
    eye(c, 88, -95, 32)
    fillPoly(c, [[-34, -55], [34, -55], [0, 10]], '#ff9c3b')
  },
  // 65 fox: clever red fox face
  (c) => {
    fillBase(c, grad(c, -60, -60, 440, '#ff9e57', '#d95826'))
    // white cheek fur sweeping down to chin
    oval(c, -175, 165, 185, 135, '#fff8ed', 0.45)
    oval(c, 175, 165, 185, 135, '#fff8ed', -0.45)
    // dark ear tips & pink inner ears
    fillPoly(c, [[-145, -185], [-255, -310], [-265, -145]], '#ffe0c7')
    fillPoly(c, [[145, -185], [255, -310], [265, -145]], '#ffe0c7')
    eye(c, -102, 25, 25)
    eye(c, 102, 25, 25)
    cheek(c, -165, 90, 32, 18)
    cheek(c, 165, 90, 32, 18)
    oval(c, 0, 245, 44, 32, '#3d2a24')
    smile(c, 0, 135, 42, 9)
  },
  // 66 puppy: floppy-eared puppy face
  (c) => {
    fillBase(c, grad(c, -55, -55, 440, '#ffe3b3', '#dfa562'))
    // dark floppy ears on outer sides
    c.fillStyle = '#9e6238'
    c.fillRect(-370, -180, 145, 420)
    c.fillRect(225, -180, 145, 420)
    // cute eye spot
    oval(c, -85, -30, 74, 62, '#b87646', -0.2)
    // snout & happy tongue
    oval(c, 0, 118, 112, 82, '#fff8ed')
    oval(c, 0, 188, 34, 48, '#ff7d99')
    eye(c, -85, -28, 25)
    eye(c, 85, -28, 25)
    cheek(c, -145, 55, 28, 16)
    cheek(c, 145, 55, 28, 16)
    oval(c, 0, 82, 38, 26, '#452e22')
    smile(c, -26, 122, 28, 9)
    smile(c, 26, 122, 28, 9)
  },
  // 67 pig: rosy cheerful piggy
  (c) => {
    fillBase(c, grad(c, -60, -60, 440, '#ffd4df', '#f28fa8'))
    // inner ears
    oval(c, -210, -210, 56, 42, '#f06c8e', 0.5)
    oval(c, 210, -210, 56, 42, '#f06c8e', -0.5)
    // big snout
    oval(c, 0, 105, 118, 86, '#ffabc2')
    oval(c, -42, 100, 22, 32, '#c94f70')
    oval(c, 42, 100, 22, 32, '#c94f70')
    eye(c, -110, -25, 25)
    eye(c, 110, -25, 25)
    cheek(c, -178, 55, 34, 20)
    cheek(c, 178, 55, 34, 20)
    smile(c, 0, 195, 42, 9)
  },
  // 68 frog: smiling green frog
  (c) => {
    fillBase(c, grad(c, -60, -40, 440, '#96eb86', '#46b054'))
    oval(c, 0, 215, 215, 125, '#e8f9b8')
    dot(c, -175, -205, 76, '#ffffff')
    dot(c, 175, -205, 76, '#ffffff')
    eye(c, -175, -205, 36)
    eye(c, 175, -205, 36)
    cheek(c, -205, 35, 42, 24)
    cheek(c, 205, 35, 42, 24)
    smile(c, 0, -5, 105, 14, '#2a6b38')
  },
  // 69 panda: sitting black-and-white panda
  (c) => {
    fillBase(c, grad(c, -60, -60, 440, '#ffffff', '#e6edf2'))
    // black ears
    dot(c, -165, -290, 82, '#3d3942')
    dot(c, 165, -290, 82, '#3d3942')
    // black shoulder band & paws
    oval(c, -215, 55, 98, 72, '#3d3942', 0.45)
    oval(c, 215, 55, 98, 72, '#3d3942', -0.45)
    dot(c, -165, 255, 92, '#3d3942')
    dot(c, 165, 255, 92, '#3d3942')
    dot(c, -165, 255, 44, '#ffafc2')
    dot(c, 165, 255, 44, '#ffafc2')
    // eye patches & face
    oval(c, -68, -165, 48, 38, '#3d3942', -0.35)
    oval(c, 68, -165, 48, 38, '#3d3942', 0.35)
    eye(c, -66, -168, 17)
    eye(c, 66, -168, 17)
    oval(c, 0, -118, 24, 16, '#3d3942')
    smile(c, 0, -104, 24, 8)
  },
  // 70 lion: fluffy golden lion
  (c) => {
    fillBase(c, grad(c, -60, -60, 380, '#ffac47', '#d96b1f'))
    dot(c, -140, -150, 52, '#ffd46b')
    dot(c, 140, -150, 52, '#ffd46b')
    dot(c, 0, 10, 205, grad(c, -45, -45, 230, '#ffe88a', '#f2b238'))
    eye(c, -74, -22, 24)
    eye(c, 74, -22, 24)
    cheek(c, -128, 38, 30, 18)
    cheek(c, 128, 38, 30, 18)
    fillPoly(c, [[-34, 22], [34, 22], [0, 58]], '#9c4e24')
    smile(c, -26, 74, 28, 9)
    smile(c, 26, 74, 28, 9)
  },
  // 71 ladybug: spotted red ladybug
  (c) => {
    fillBase(c, grad(c, -80, 0, 420, '#ff7378', '#d62b3b'))
    // black head on top
    c.fillStyle = '#3d363b'
    c.fillRect(-190, -360, 380, 190)
    // wing seam & black spots
    strokeLine(c, [[0, -170], [0, 360]], '#3d363b', 18)
    for (const [x, y, r] of [[-145, -15, 46], [145, -15, 46], [-165, 145, 52], [165, 145, 52], [-78, 245, 34], [78, 245, 34]])
      dot(c, x, y, r, '#3d363b')
    eye(c, -52, -245, 18)
    eye(c, 52, -245, 18)
    shine(c, -110, -90, 42, 22, -0.45, 0.35)
  },
  // 72 bee: striped buzzing bumblebee
  (c) => {
    fillBase(c, grad(c, 40, 20, 420, '#fff078', '#f2b229'))
    // translucent blue wings at top
    c.fillStyle = '#cfeeff'
    c.fillRect(-250, -300, 520, 205)
    // dark stripes across body
    c.fillStyle = '#4a362c'
    c.fillRect(-135, -75, 62, 360)
    c.fillRect(0, -75, 62, 360)
    c.fillRect(-370, 30, 125, 180)
    eye(c, 215, 65, 25)
    cheek(c, 235, 125, 28, 16)
    smile(c, 278, 118, 28, 9)
  },
  // 73 snail: rosy snail with spiral shell
  (c) => {
    fillBase(c, grad(c, 120, 110, 440, '#ffe399', '#e8a852'))
    // round spiral shell
    dot(c, -100, -45, 235, grad(c, -165, -110, 260, '#ff9c82', '#d95454'))
    c.save()
    c.strokeStyle = '#ffe2b8'
    c.lineWidth = 22
    c.lineCap = 'round'
    c.beginPath()
    for (let i = 0; i <= 70; i++) {
      const a = i * 0.24
      const r = i * 2.4
      const x = -100 + Math.cos(a) * r
      const y = -45 + Math.sin(a) * r
      if (i) c.lineTo(x, y)
      else c.moveTo(x, y)
    }
    c.stroke()
    c.restore()
    eye(c, 272, -45, 24)
    cheek(c, 265, 18, 24, 14)
    smile(c, 298, 25, 24, 8)
  },
  // 74 crab: cheerful coral crab
  (c) => {
    fillBase(c, grad(c, -60, -40, 440, '#ff8d7a', '#de4040'))
    oval(c, 0, 105, 175, 115, '#ffb39e')
    eye(c, -95, 25, 26)
    eye(c, 95, 25, 26)
    cheek(c, -155, 82, 30, 18)
    cheek(c, 155, 82, 30, 18)
    smile(c, 0, 75, 48, 10)
    shine(c, -235, -210, 32, 22, -0.5, 0.35)
    shine(c, 235, -210, 32, 22, 0.5, 0.35)
  },
  // 75 seahorse: cheerful ocean seahorse
  (c) => {
    fillBase(c, grad(c, -40, -80, 460, '#8ae8d5', '#32a898'))
    // sunny belly ridges
    oval(c, 95, 45, 95, 145, '#ffe585')
    for (const y of [-30, 20, 70, 120]) strokeLine(c, [[30, y], [165, y]], 'rgba(204,135,28,0.35)', 10)
    // dorsal fin & cute eye
    oval(c, -155, -85, 42, 72, '#ffd46b', -0.25)
    eye(c, 45, -225, 25)
    cheek(c, 65, -172, 24, 14)
  },
  // 76 bird: bright blue songbird
  (c) => {
    fillBase(c, grad(c, 40, -80, 440, '#85d6ff', '#3b95d6'))
    // orange beak on right
    c.fillStyle = '#ff9c3b'
    c.fillRect(245, -145, 135, 130)
    // sunny wing & pale belly
    oval(c, -35, 45, 145, 95, '#62b8f0', -0.3)
    oval(c, 35, 175, 165, 95, '#e8f7ff')
    eye(c, 165, -135, 24)
    cheek(c, 160, -82, 24, 14)
  },
  // 77 giraffe: spotted golden giraffe
  (c) => {
    fillBase(c, grad(c, 40, -60, 460, '#ffe678', '#f0ad32'))
    // brown ossicones & hooves
    c.fillStyle = '#9e5d30'
    c.fillRect(120, -370, 150, 58)
    c.fillRect(-230, 275, 480, 70)
    // giraffe spots
    for (const [x, y, r] of [
      [155, -105, 26], [135, 5, 32], [-15, 20, 38], [-115, 35, 34],
      [75, 105, 32], [-175, 115, 28], [-150, 210, 24], [155, 205, 26],
    ])
      dot(c, x, y, r, '#b86b32')
    eye(c, 225, -265, 20)
    cheek(c, 245, -222, 20, 12)
  },
  // 78 train: cheerful red & blue steam locomotive
  (c) => {
    fillBase(c, grad(c, 0, -40, 460, '#ff7d78', '#d93d45'))
    // blue cab on left & yellow chimney on right
    c.fillStyle = '#5eb8f0'
    c.fillRect(-355, -290, 330, 460)
    windowPane(c, -185, -145, 155, 135)
    c.fillStyle = '#ffe066'
    c.fillRect(105, -280, 160, 195)
    // wheels
    for (const x of [-175, 175]) {
      dot(c, x, 190, 82, '#4a4347')
      dot(c, x, 190, 44, '#ffe066')
    }
  },
  // 79 truck: bright blue delivery truck
  (c) => {
    fillBase(c, grad(c, -120, -80, 460, '#7ed1ff', '#3f95d6'))
    // yellow cab on right
    c.fillStyle = '#ffd966'
    c.fillRect(62, -130, 315, 310)
    fillPoly(c, [[115, -80], [225, -80], [295, 10], [115, 10]], '#d6f2ff')
    starShape(c, -145, -45, 78, 34, '#fff4a6')
    for (const x of [-185, 185]) {
      dot(c, x, 192, 82, '#4a4347')
      dot(c, x, 192, 42, '#e8e0d5')
    }
  },
  // 80 bus: sunny yellow school bus
  (c) => {
    fillBase(c, vgrad(c, -210, 180, '#ffe66b', '#f2ad29'))
    for (const x of [-215, -72, 72, 215]) {
      c.fillStyle = '#c4ecff'
      c.beginPath()
      c.roundRect(x - 52, -145, 104, 125, 22)
      c.fill()
    }
    c.fillStyle = '#4a4347'
    c.fillRect(-360, 15, 720, 26)
    for (const x of [-180, 180]) {
      dot(c, x, 188, 78, '#4a4347')
      dot(c, x, 188, 38, '#e8e0d5')
    }
  },
  // 81 helicopter: bright rescue chopper
  (c) => {
    fillBase(c, grad(c, 80, 20, 460, '#ff8b78', '#de4545'))
    // rotor & tail blades
    c.fillStyle = '#5c6675'
    c.fillRect(-260, -310, 540, 125)
    c.fillRect(-375, -100, 105, 290)
    // big cockpit glass
    oval(c, 225, 25, 125, 105, grad(c, 195, -20, 140, '#e3f7ff', '#6cc4f2'))
    // stripe
    c.fillStyle = '#ffe36e'
    c.fillRect(-280, 35, 360, 34)
  },
  // 82 hot air balloon: striped rainbow balloon
  (c) => {
    // woven basket bottom
    fillBase(c, vgrad(c, 165, 350, '#d99552', '#9e5d2e'))
    // balloon envelope
    c.fillStyle = '#ff7b8f'
    c.fillRect(-340, -370, 680, 555)
    for (const [rx, color] of [[220, '#ffe066'], [135, '#72cef5'], [55, '#8de0a0']] as [number, string][]) {
      oval(c, 0, -100, rx, 290, color)
    }
    shine(c, -125, -185, 48, 95, -0.35, 0.34)
  },
  // 83 ufo: friendly flying saucer
  (c) => {
    fillBase(c, grad(c, -60, 20, 440, '#c8d6e6', '#7d92ab'))
    // glass dome with tiny green alien!
    c.fillStyle = '#9be8ff'
    c.fillRect(-220, -290, 440, 210)
    dot(c, 0, -135, 58, '#8be388')
    eye(c, -22, -145, 12)
    eye(c, 22, -145, 12)
    // glowing rim lights
    for (const x of [-240, -120, 0, 120, 240]) dot(c, x, 45, 32, '#ffe46b')
  },
  // 84 castle: storybook fairy castle
  (c) => {
    fillBase(c, vgrad(c, -120, 310, '#fff2db', '#e6cfb1'))
    // purple conical roofs
    fillPoly(c, [[-140, -210], [0, -375], [140, -210]], '#a87de8')
    fillPoly(c, [[-360, -95], [-270, -270], [-180, -95]], '#ff7d9c')
    fillPoly(c, [[180, -95], [270, -270], [360, -95]], '#ff7d9c')
    // grand gate & tower windows
    c.fillStyle = '#a3643d'
    c.beginPath()
    c.roundRect(-85, 115, 170, 205, [85, 85, 0, 0])
    c.fill()
    for (const [x, y] of [[0, -110], [-255, 25], [255, 25]]) porthole(c, x, y, 36, '#fff2db')
  },
  // 85 lighthouse: red-and-white coastal lighthouse
  (c) => {
    fillBase(c, '#fffaf0')
    // red stripes
    c.fillStyle = '#eb4e5e'
    c.fillRect(-260, -380, 520, 145)
    c.fillRect(-260, -55, 520, 110)
    c.fillRect(-260, 165, 520, 110)
    // glowing lantern room
    c.fillStyle = '#fff08a'
    c.fillRect(-150, -235, 300, 115)
    // door
    c.fillStyle = '#5c463b'
    c.beginPath()
    c.roundRect(-45, 235, 90, 110, [45, 45, 0, 0])
    c.fill()
  },
  // 86 leaf: fresh green leaf with veins
  (c) => {
    fillBase(c, grad(c, -70, -80, 440, '#9be885', '#42a354'))
    c.fillStyle = '#7d5438'
    c.fillRect(-85, 235, 170, 130)
    strokeLine(c, [[0, -310], [0, 240]], '#d8f7b0', 18)
    for (const [y, w] of [[-155, 105], [-35, 165], [85, 145]]) {
      strokeLine(c, [[0, y], [-w, y - 65]], '#d8f7b0', 14)
      strokeLine(c, [[0, y], [w, y - 65]], '#d8f7b0', 14)
    }
    shine(c, -105, -105, 38, 72, 0.3, 0.25)
  },
  // 87 tulip: blooming red-pink tulip with green leaves
  (c) => {
    fillBase(c, grad(c, -40, 140, 420, '#85df8a', '#3fa358'))
    // tulip blossom top
    fillPoly(c, [[-260, -370], [260, -370], [260, 60], [-260, 60]], grad(c, -60, -180, 320, '#ff8eb3', '#e03e72'))
    oval(c, 0, -135, 78, 165, 'rgba(255,215,230,0.32)')
    shine(c, -110, -165, 26, 65, 0.2, 0.34)
  },
  // 88 clover: lucky four-leaf clover
  (c) => {
    fillBase(c, grad(c, -60, -60, 440, '#94eb8b', '#3ca352'))
    for (const [x, y] of [[-155, -165], [155, -165], [-165, 115], [165, 115]])
      strokeLine(c, [[0, 0], [x, y]], '#d5f7b0', 14)
    dot(c, 0, -10, 38, '#ffe678')
  },
  // 89 sun: warm smiling sun
  (c) => {
    fillBase(c, grad(c, -50, -60, 400, '#fff285', '#f5a623'))
    dot(c, 0, 0, 215, grad(c, -55, -55, 240, '#fff7a8', '#ffca3a'))
    face(c, 0, 10, 0.92)
  },
  // 90 rainbow: colorful rainbow arch with clouds
  (c) => {
    fillBase(c, '#ffffff')
    const bands = ['#ff7888', '#ffb35c', '#ffe66b', '#7be094', '#72c8f5', '#b894f5']
    bands.forEach((color, i) => {
      c.save()
      c.strokeStyle = color
      c.lineWidth = 42
      c.beginPath()
      c.arc(0, 125, 365 - i * 38, Math.PI, 0)
      c.stroke()
      c.restore()
    })
    // fluffy white clouds at feet
    for (const s of [-1, 1]) {
      oval(c, s * 245, 205, 135, 95, '#ffffff')
      oval(c, s * 190, 165, 95, 75, '#eef8ff')
    }
  },
  // 91 umbrella: colorful striped umbrella
  (c) => {
    // handle
    fillBase(c, '#d68f52')
    // canopy stripes
    c.fillStyle = '#ff7b94'
    c.fillRect(-370, -360, 740, 415)
    oval(c, 0, -160, 195, 260, '#ffe36e')
    oval(c, 0, -160, 82, 260, '#72cef5')
    shine(c, -145, -185, 65, 28, -0.45, 0.35)
  },
  // 92 beanie hat: cozy striped winter beanie
  (c) => {
    fillBase(c, grad(c, -70, -40, 420, '#85d6ff', '#3f95d6'))
    // pom-pom top
    dot(c, 0, -295, 95, '#fff8f2')
    // yellow patterned stripe
    c.fillStyle = '#ffe066'
    c.fillRect(-350, -35, 700, 62)
    for (const x of [-200, -100, 0, 100, 200]) dot(c, x, -4, 18, '#ff6b86')
    // pink ribbed cuff
    c.fillStyle = '#ff7b94'
    c.fillRect(-360, 105, 720, 210)
    for (let x = -255; x <= 255; x += 64) strokeLine(c, [[x, 125], [x, 285]], 'rgba(255,255,255,0.35)', 14)
  },
  // 93 dress: polka-dot party dress
  (c) => {
    fillBase(c, grad(c, -60, -40, 440, '#ffb0cc', '#e85b92'))
    // white polka dots on skirt
    for (const [x, y] of [[-125, 125], [0, 95], [125, 125], [-195, 245], [-65, 225], [65, 225], [195, 245]])
      dot(c, x, y, 26, 'rgba(255,250,244,0.65)')
    // ribbon belt
    c.fillStyle = '#ffe36e'
    c.fillRect(-200, -18, 400, 46)
    dot(c, 0, 5, 34, '#ff9c38')
  },
  // 94 key: golden treasure key
  (c) => {
    fillBase(c, grad(c, -120, -80, 460, '#fff08a', '#e69f24'))
    dot(c, -175, 0, 72, '#fff5da')
    strokeLine(c, [[-10, 0], [295, 0]], 'rgba(186,115,18,0.38)', 22)
    shine(c, -215, -95, 58, 22, -0.45, 0.42)
  },
  // 95 anchor: sturdy navy sea anchor
  (c) => {
    fillBase(c, grad(c, -60, -80, 460, '#7898bd', '#3c587a'))
    dot(c, 0, -265, 42, '#fff5da')
    c.fillStyle = '#ffe066'
    c.fillRect(-250, -155, 500, 46)
    shine(c, -20, 45, 22, 130, 0, 0.25)
  },
  // 96 lightbulb: bright glowing bulb
  (c) => {
    // metal base
    fillBase(c, vgrad(c, 165, 360, '#cfd9e3', '#8c9ba8'))
    for (const y of [210, 255, 300]) strokeLine(c, [[-150, y], [150, y]], '#687887', 12)
    // glowing yellow glass
    c.fillStyle = grad(c, -45, -145, 320, '#fff9bd', '#ffd23f')
    c.fillRect(-320, -370, 640, 540)
    // filament smile
    strokeLine(c, [[-65, 155], [-45, -20], [0, -55], [45, -20], [65, 155]], '#f09424', 14)
    shine(c, -115, -185, 45, 78, -0.35, 0.5)
  },
  // 97 pencil: sunny school pencil
  (c) => {
    fillBase(c, '#ffd64f')
    c.fillStyle = '#ffe98c'
    c.fillRect(-140, -180, 92, 360)
    c.fillStyle = '#f0b024'
    c.fillRect(48, -180, 92, 360)
    // pink eraser & silver ferrule
    c.fillStyle = '#ff94b3'
    c.fillRect(-150, -370, 300, 145)
    c.fillStyle = '#cfd9e3'
    c.fillRect(-150, -230, 300, 62)
    // wood & graphite tip
    c.fillStyle = '#f5d2a4'
    c.fillRect(-150, 155, 300, 220)
    c.fillStyle = '#4a3a35'
    c.fillRect(-80, 285, 160, 100)
  },
  // 98 backpack: cheerful school backpack
  (c) => {
    fillBase(c, grad(c, -60, -80, 440, '#ff8d7a', '#de4848'))
    // top flap
    oval(c, 0, -155, 295, 135, '#ffad85')
    // front pocket
    c.fillStyle = '#ffe066'
    c.beginPath()
    c.roundRect(-175, 45, 350, 195, 44)
    c.fill()
    strokeLine(c, [[-145, 95], [145, 95]], '#d98c24', 12)
    dot(c, 0, 95, 18, '#fff7e6')
    // side pockets
    c.fillStyle = '#6ecbf5'
    c.fillRect(-355, 85, 85, 210)
    c.fillRect(270, 85, 85, 210)
  },
  // 99 guitar: warm acoustic guitar
  (c) => {
    fillBase(c, grad(c, -60, 80, 440, '#f2b86b', '#c77532'))
    // neck & headstock
    c.fillStyle = '#6e452c'
    c.fillRect(-110, -370, 220, 310)
    // soundhole & bridge
    dot(c, 0, 85, 76, '#4f301e')
    c.strokeStyle = '#ffe599'
    c.lineWidth = 12
    c.beginPath()
    c.arc(0, 85, 92, 0, tau)
    c.stroke()
    c.fillStyle = '#5c3722'
    c.fillRect(-95, 225, 190, 34)
    // strings
    for (const x of [-24, -8, 8, 24]) strokeLine(c, [[x, -310], [x, 235]], 'rgba(255,248,230,0.75)', 4)
  },
  // 100 kite: four-color diamond kite
  (c) => {
    fillPoly(c, [[-340, -380], [0, -380], [0, -85], [-340, -85]], '#ff7888')
    fillPoly(c, [[0, -380], [340, -380], [340, -85], [0, -85]], '#ffe066')
    fillPoly(c, [[-340, -85], [0, -85], [0, 380], [-340, 380]], '#72cef5')
    fillPoly(c, [[0, -85], [340, -85], [340, 380], [0, 380]], '#8de0a0')
    strokeLine(c, [[0, -370], [0, 370]], '#fff9eb', 14)
    strokeLine(c, [[-320, -85], [320, -85]], '#fff9eb', 14)
    // tail bow
    c.fillStyle = '#ff7888'
    c.fillRect(-160, 255, 320, 120)
  },
  // 101 robot: cute friendly tin robot
  (c) => {
    fillBase(c, grad(c, -60, -40, 460, '#9bd8ff', '#549cd6'))
    // red antenna bulb
    dot(c, 0, -315, 42, '#ff6378')
    // visor face
    c.fillStyle = '#3d4c5c'
    c.beginPath()
    c.roundRect(-145, -205, 290, 95, 32)
    c.fill()
    dot(c, -65, -158, 26, '#ffe66b')
    dot(c, 65, -158, 26, '#ffe66b')
    // chest control panel
    c.fillStyle = '#fff5e0'
    c.beginPath()
    c.roundRect(-125, 10, 250, 155, 28)
    c.fill()
    dot(c, -55, 65, 26, '#ff6b86')
    dot(c, 15, 65, 26, '#ffe066')
    dot(c, 75, 65, 20, '#62d48f')
    c.fillStyle = '#5eb8f0'
    c.fillRect(-85, 112, 170, 24)
  },
]

// Draws the filled cartoon illustration clipped cleanly inside the outline shape.
export function drawOutlineArt(c: Ctx, levelIndex: number, shape: Point[], outlineStroke = false) {
  const art = outlineArt[levelIndex]
  if (!art) return
  c.save()
  poly(c, shape)
  c.clip()
  art(c)
  c.restore()
  if (outlineStroke) {
    c.save()
    poly(c, shape)
    c.strokeStyle = 'rgba(92,66,52,0.28)'
    c.lineWidth = 22
    c.lineJoin = 'round'
    c.stroke()
    c.restore()
  }
}

// Helper to reuse an existing outline illustration as a standalone icon.
const fromOutline = (index: number) => (c: Ctx) => drawOutlineArt(c, index, outlines[index], true)

type LetterCard = {
  word: string
  highlight: number
  draw: (c: Ctx) => void
}

// 33 kid-friendly Ukrainian alphabet illustrations (reusing 13 existing outline arts).
const ukrainianArt: Record<string, LetterCard> = {
  А: {
    word: 'АНАНАС',
    highlight: 0,
    draw: (c) => {
      // green crown leaves
      for (const [dx, rot, h] of [[-75, -0.55, 145], [75, 0.55, 145], [-35, -0.25, 175], [35, 0.25, 175], [0, 0, 195]])
        oval(c, dx, -205, 38, h * 0.58, '#4fb864', rot)
      // golden pineapple body
      oval(c, 0, 75, 195, 230, grad(c, -60, -10, 260, '#ffe875', '#f2a429'))
      c.save()
      c.beginPath()
      c.ellipse(0, 75, 195, 230, 0, 0, tau)
      c.clip()
      c.strokeStyle = 'rgba(204,122,22,0.45)'
      c.lineWidth = 12
      for (let i = -320; i <= 320; i += 74) {
        c.beginPath()
        c.moveTo(i, -180)
        c.lineTo(i + 280, 340)
        c.moveTo(i, -180)
        c.lineTo(i - 280, 340)
        c.stroke()
      }
      c.restore()
      face(c, 0, 82, 0.72)
    },
  },
  Б: {
    word: 'БДЖІЛКА',
    highlight: 0,
    draw: (c) => {
      // wings
      oval(c, -85, -145, 95, 130, 'rgba(195,238,255,0.9)', -0.35)
      oval(c, 70, -145, 95, 130, 'rgba(195,238,255,0.9)', 0.35)
      // antennae
      strokeLine(c, [[120, -90], [185, -195]], '#4d3930', 14)
      strokeLine(c, [[170, -65], [250, -145]], '#4d3930', 14)
      dot(c, 185, -195, 22, '#4d3930')
      dot(c, 250, -145, 22, '#4d3930')
      // stinger
      fillPoly(c, [[-210, 45], [-295, 72], [-210, 102]], '#4d3930')
      // yellow plump body with stripes
      c.save()
      c.beginPath()
      c.ellipse(10, 68, 225, 165, 0, 0, tau)
      c.fillStyle = grad(c, -40, 0, 260, '#fff078', '#f5b62b')
      c.fill()
      c.clip()
      c.fillStyle = '#4d3930'
      c.fillRect(-135, -120, 56, 380)
      c.fillRect(-15, -120, 56, 380)
      c.restore()
      eye(c, 128, 35, 24)
      cheek(c, 152, 92, 26, 16)
      smile(c, 185, 80, 28, 9)
    },
  },
  В: { word: 'ВЕДМІДЬ', highlight: 0, draw: fromOutline(28) },
  Г: { word: 'ГРИБ', highlight: 0, draw: fromOutline(19) },
  Ґ: {
    word: 'ҐУДЗИК',
    highlight: 0,
    draw: (c) => {
      dot(c, 0, 0, 295, grad(c, -90, -95, 340, '#ff98b5', '#e04f7c'))
      dot(c, 0, 0, 228, grad(c, 60, 60, 260, '#e85a86', '#ffa3be'))
      for (const [x, y] of [[-62, -62], [62, -62], [-62, 62], [62, 62]]) dot(c, x, y, 30, '#fff7ed')
      strokeLine(c, [[-62, -62], [62, 62]], '#ffe36e', 24)
      strokeLine(c, [[62, -62], [-62, 62]], '#ffe36e', 24)
      shine(c, -110, -145, 78, 32, -0.65, 0.35)
    },
  },
  Д: { word: 'ДИНОЗАВР', highlight: 0, draw: fromOutline(47) },
  Е: { word: 'ЕСКІМО', highlight: 0, draw: fromOutline(41) },
  Є: {
    word: 'ЄДИНОРІГ',
    highlight: 0,
    draw: (c) => {
      // rainbow mane tufts
      oval(c, -155, -80, 75, 115, '#ff8eb0', -0.4)
      oval(c, -175, 45, 72, 105, '#ffe066', -0.25)
      oval(c, -155, 165, 68, 95, '#7ee0ff', -0.1)
      // ears
      oval(c, -75, -185, 45, 85, '#fff9f2', -0.3)
      oval(c, -75, -185, 24, 52, '#ffafc2', -0.3)
      oval(c, 75, -185, 45, 85, '#fff9f2', 0.3)
      oval(c, 75, -185, 24, 52, '#ffafc2', 0.3)
      // golden horn
      fillPoly(c, [[-44, -145], [0, -340], [44, -145]], grad(c, -10, -250, 140, '#fff299', '#f2aa29'))
      strokeLine(c, [[-26, -205], [24, -225]], '#d98a1e', 10)
      strokeLine(c, [[-16, -260], [16, -274]], '#d98a1e', 10)
      // neck & head
      oval(c, -25, 195, 118, 130, '#fff9f2')
      oval(c, 35, 35, 185, 155, grad(c, -20, -40, 220, '#ffffff', '#f2e6de'))
      oval(c, 125, 85, 105, 85, '#ffd9e6')
      eye(c, 38, -5, 26)
      cheek(c, 78, 60, 28, 16)
      smile(c, 148, 95, 30, 9)
    },
  },
  Ж: {
    word: 'ЖАБКА',
    highlight: 0,
    draw: (c) => {
      // cute frog legs & body
      oval(c, -165, 210, 88, 52, '#5cc464', -0.25)
      oval(c, 165, 210, 88, 52, '#5cc464', 0.25)
      oval(c, 0, 75, 245, 190, grad(c, -60, -20, 260, '#96eb86', '#4ab558'))
      oval(c, 0, 140, 165, 105, '#e8f9b8')
      // big perched eyes
      dot(c, -125, -115, 92, '#7ce073')
      dot(c, 125, -115, 92, '#7ce073')
      dot(c, -125, -115, 62, '#ffffff')
      dot(c, 125, -115, 62, '#ffffff')
      eye(c, -125, -115, 32)
      eye(c, 125, -115, 32)
      cheek(c, -165, 62, 36, 22)
      cheek(c, 165, 62, 36, 22)
      smile(c, 0, 15, 82, 14, '#2d6e3a')
    },
  },
  З: { word: 'ЗАЙЧИК', highlight: 0, draw: fromOutline(11) },
  И: {
    word: 'ИНДИК',
    highlight: 0,
    draw: (c) => {
      // colorful fan tail feathers
      const colors = ['#ff6b7a', '#ffa147', '#ffe066', '#6bd482', '#64c2f5', '#b88ef2', '#ff85b3']
      for (let i = 0; i < 7; i++) {
        const a = -1.25 + (i * 2.5) / 6
        oval(c, Math.sin(a) * 165, -45 - Math.cos(a) * 145, 58, 145, colors[i], a)
      }
      // plump turkey body
      oval(c, 0, 115, 165, 145, grad(c, -45, 55, 190, '#c77e4c', '#8c4f28'))
      // head
      dot(c, 0, -55, 86, grad(c, -25, -80, 95, '#d48d59', '#99582d'))
      // red wattle & beak
      oval(c, 22, 18, 22, 42, '#ef4c5e', 0.2)
      fillPoly(c, [[-34, -32], [34, -32], [0, 14]], '#ffb838')
      eye(c, -34, -72, 18)
      eye(c, 34, -72, 18)
      // feet
      strokeLine(c, [[-55, 245], [-55, 295]], '#f29f38', 18)
      strokeLine(c, [[55, 245], [55, 295]], '#f29f38', 18)
    },
  },
  І: {
    word: 'ІГЛУ',
    highlight: 0,
    draw: (c) => {
      // snow ground
      oval(c, 0, 220, 315, 85, '#dff4ff')
      // dome
      c.save()
      c.beginPath()
      c.arc(0, 195, 285, Math.PI, 0)
      c.closePath()
      c.fillStyle = grad(c, -80, -30, 320, '#ffffff', '#b5e3fc')
      c.fill()
      c.clip()
      c.strokeStyle = '#85c8f0'
      c.lineWidth = 10
      for (const y of [-15, 65, 140]) strokeLine(c, [[-300, y], [300, y]], '#85c8f0', 10)
      for (const [x, y0, y1] of [[-120, -15, 65], [0, -100, -15], [120, -15, 65], [-190, 65, 140], [190, 65, 140]])
        strokeLine(c, [[x, y0], [x, y1]], '#85c8f0', 10)
      c.restore()
      // arched entrance
      c.fillStyle = '#4e91c7'
      c.beginPath()
      c.arc(0, 195, 95, Math.PI, 0)
      c.closePath()
      c.fill()
      c.strokeStyle = '#ffffff'
      c.lineWidth = 22
      c.stroke()
    },
  },
  Ї: {
    word: 'ЇЖАК',
    highlight: 0,
    draw: (c) => {
      // spiky coat
      c.beginPath()
      for (let i = 0; i < 24; i++) {
        const a = (i * tau) / 24
        const r = i % 2 ? 255 : 195
        const x = -45 + Math.cos(a) * r
        const y = 30 + Math.sin(a) * (r * 0.85)
        if (i) c.lineTo(x, y)
        else c.moveTo(x, y)
      }
      c.closePath()
      c.fillStyle = '#8a624a'
      c.fill()
      // little apple on back
      dot(c, -70, -175, 52, '#f25464')
      oval(c, -45, -230, 26, 14, '#5ec468', -0.5)
      // cream face on right
      oval(c, 120, 75, 165, 125, grad(c, 90, 25, 180, '#fff2dc', '#e5c49b'))
      dot(c, 280, 62, 26, '#3d2a22')
      eye(c, 155, 25, 22)
      cheek(c, 165, 80, 26, 15)
      smile(c, 210, 95, 28, 8)
      // tiny ear & feet
      dot(c, 55, -25, 36, '#e5c49b')
      oval(c, -90, 215, 42, 24, '#6e4c38')
      oval(c, 65, 215, 42, 24, '#6e4c38')
    },
  },
  Й: {
    word: 'ЙОГУРТ',
    highlight: 0,
    draw: (c) => {
      // spoon handle
      strokeLine(c, [[55, -145], [145, -290]], '#c9d6e3', 28)
      dot(c, 145, -290, 22, '#dbe6f0')
      // yogurt cup
      fillPoly(c, [[-195, -95], [195, -95], [145, 275], [-145, 275]], grad(c, -60, 40, 280, '#ffffff', '#e6f0fa'))
      // pink strawberry band
      fillPoly(c, [[-175, 15], [175, 15], [158, 175], [-158, 175]], '#ff9cb8')
      // rim & creamy swirl top
      oval(c, 0, -95, 212, 48, '#ffd4e3')
      oval(c, 0, -135, 145, 58, '#fff7fa')
      oval(c, 0, -178, 82, 42, '#ffffff')
      // cute strawberry icon on cup
      dot(c, 0, 95, 48, '#f04c64')
      oval(c, 0, 52, 34, 14, '#5ec468')
      for (const [x, y] of [[-16, 85], [16, 85], [0, 112]]) dot(c, x, y, 5, '#ffe585')
    },
  },
  К: { word: 'КІТ', highlight: 0, draw: fromOutline(27) },
  Л: {
    word: 'ЛЕВ',
    highlight: 0,
    draw: (c) => {
      // fluffy scalloped mane
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12
        dot(c, Math.cos(a) * 215, Math.sin(a) * 215, 92, i % 2 ? '#e6842e' : '#f29c38')
      }
      // ears
      dot(c, -155, -155, 52, '#ffd670')
      dot(c, 155, -155, 52, '#ffd670')
      // golden face
      dot(c, 0, 10, 185, grad(c, -45, -45, 210, '#ffe685', '#f5b841'))
      eye(c, -68, -22, 24)
      eye(c, 68, -22, 24)
      cheek(c, -118, 35, 28, 17)
      cheek(c, 118, 35, 28, 17)
      fillPoly(c, [[-32, 22], [32, 22], [0, 56]], '#a3562a')
      smile(c, -24, 72, 26, 9)
      smile(c, 24, 72, 26, 9)
    },
  },
  М: { word: 'МЕТЕЛИК', highlight: 0, draw: fromOutline(10) },
  Н: {
    word: 'НОСОРІГ',
    highlight: 0,
    draw: (c) => {
      // ears
      oval(c, -145, -180, 48, 82, '#8fa6bd', -0.45)
      oval(c, 145, -180, 48, 82, '#8fa6bd', 0.45)
      oval(c, -145, -180, 26, 50, '#f2bfd0', -0.45)
      oval(c, 145, -180, 26, 50, '#f2bfd0', 0.45)
      // head
      oval(c, 0, 25, 235, 215, grad(c, -60, -50, 260, '#bfd1e3', '#809ab5'))
      // lower snout
      oval(c, 0, 125, 195, 115, '#cedde8')
      // big cute ivory horn in middle!
      fillPoly(c, [[-64, 95], [0, -125], [64, 95]], grad(c, -18, 0, 120, '#fffdf5', '#dfd0b8'))
      eye(c, -115, -30, 24)
      eye(c, 115, -30, 24)
      cheek(c, -158, 45, 28, 16)
      cheek(c, 158, 45, 28, 16)
      dot(c, -75, 155, 16, '#5f748a')
      dot(c, 75, 155, 16, '#5f748a')
    },
  },
  О: {
    word: 'ОЛІВЕЦЬ',
    highlight: 0,
    draw: (c) => {
      c.save()
      c.translate(0, -18)
      c.rotate(0.65)
      // pink eraser
      c.fillStyle = '#ff99b3'
      c.beginPath()
      c.roundRect(-78, -285, 156, 95, [42, 42, 0, 0])
      c.fill()
      // silver band
      c.fillStyle = '#cfd9e3'
      c.fillRect(-78, -200, 156, 48)
      // yellow pencil shaft
      c.fillStyle = '#ffd64f'
      c.fillRect(-78, -152, 156, 310)
      c.fillStyle = '#f2b82e'
      c.fillRect(26, -152, 52, 310)
      c.fillStyle = '#ffe98c'
      c.fillRect(-78, -152, 48, 310)
      // wood cone & tip
      fillPoly(c, [[-78, 158], [78, 158], [0, 315]], '#f5d2a4')
      fillPoly(c, [[-30, 255], [30, 255], [0, 315]], '#4a3a35')
      c.restore()
    },
  },
  П: { word: 'ПІНГВІН', highlight: 0, draw: fromOutline(50) },
  Р: { word: 'РИБКА', highlight: 0, draw: fromOutline(8) },
  С: { word: 'СЛОН', highlight: 0, draw: fromOutline(48) },
  Т: {
    word: 'ТОРТ',
    highlight: 0,
    draw: (c) => {
      // candle & flame
      c.fillStyle = '#6ecbf5'
      c.fillRect(-22, -235, 44, 130)
      oval(c, 0, -275, 28, 44, '#ff9f38')
      oval(c, 0, -268, 15, 24, '#fff278')
      // cake base
      c.fillStyle = '#ffe099'
      c.beginPath()
      c.roundRect(-235, -95, 470, 330, 42)
      c.fill()
      // berry jam layer
      c.fillStyle = '#ff7b9c'
      c.fillRect(-235, 85, 470, 44)
      // pink frosting drips
      c.fillStyle = '#ff9ec0'
      c.beginPath()
      c.roundRect(-245, -108, 490, 95, 44)
      c.fill()
      for (const x of [-175, -60, 60, 175]) dot(c, x, -12, 46, '#ff9ec0')
      // cherries
      for (const x of [-135, 135]) dot(c, x, -125, 36, '#e84158')
      // plate
      oval(c, 0, 245, 285, 36, '#e6eef5')
    },
  },
  У: {
    word: 'УДАВ',
    highlight: 0,
    draw: (c) => {
      // friendly coiled green boa (nod to Candy Snake!)
      strokeLine(
        c,
        [[-220, 175], [-115, 235], [45, 215], [175, 145], [145, 30], [-75, 20], [-165, -75], [-45, -165], [115, -145]],
        '#43a86b',
        96,
      )
      strokeLine(
        c,
        [[-220, 175], [-115, 235], [45, 215], [175, 145], [145, 30], [-75, 20], [-165, -75], [-45, -165], [115, -145]],
        '#7ae096',
        72,
      )
      for (const [x, y] of [[-125, 225], [65, 200], [145, 55], [-85, 10], [-135, -105]]) dot(c, x, y, 22, '#e2f778')
      // cute head
      oval(c, 145, -135, 105, 86, '#7ae096')
      eye(c, 128, -155, 20)
      eye(c, 192, -150, 20)
      cheek(c, 105, -112, 20, 12)
      smile(c, 170, -108, 28, 8)
    },
  },
  Ф: {
    word: 'ФЛАМІНГО',
    highlight: 0,
    draw: (c) => {
      c.save()
      c.translate(0, -24)
      // slender legs
      strokeLine(c, [[-25, 115], [-25, 280]], '#f2829e', 18)
      strokeLine(c, [[30, 115], [115, 195], [25, 225]], '#f2829e', 18)
      // plump pink body
      oval(c, -25, 55, 175, 115, grad(c, -75, 5, 200, '#ffb5cb', '#f06794'))
      oval(c, -45, 55, 120, 68, '#ff8eb0')
      // S-neck & head
      strokeLine(c, [[95, 15], [135, -125], [65, -235], [135, -245]], '#ff99b8', 54)
      dot(c, 145, -235, 62, '#ff99b8')
      // curved beak
      fillPoly(c, [[192, -252], [268, -210], [248, -145], [192, -205]], '#4a3d42')
      fillPoly(c, [[192, -252], [245, -225], [192, -205]], '#fff2d9')
      eye(c, 155, -242, 16)
      c.restore()
    },
  },
  Х: { word: 'ХМАРИНКА', highlight: 0, draw: fromOutline(6) },
  Ц: {
    word: 'ЦУКЕРКА',
    highlight: 0,
    draw: (c) => {
      c.save()
      c.rotate(-0.35)
      // twisted wrapper ends
      fillPoly(c, [[-145, 0], [-325, -145], [-295, 0], [-325, 145]], '#ff7b9c')
      fillPoly(c, [[145, 0], [325, -145], [295, 0], [325, 145]], '#ff7b9c')
      // round striped candy center
      c.beginPath()
      c.arc(0, 0, 172, 0, tau)
      c.fillStyle = grad(c, -55, -55, 210, '#ffa3bc', '#eb4b78')
      c.fill()
      c.save()
      c.clip()
      for (const x of [-95, 0, 95]) {
        c.fillStyle = 'rgba(255,248,238,0.85)'
        c.fillRect(x - 22, -200, 44, 400)
      }
      c.restore()
      shine(c, -62, -68, 62, 28, -0.55, 0.45)
      c.restore()
    },
  },
  Ч: { word: 'ЧЕРЕПАХА', highlight: 0, draw: fromOutline(31) },
  Ш: {
    word: 'ШАПКА',
    highlight: 0,
    draw: (c) => {
      // fluffy pom-pom
      dot(c, 0, -245, 76, grad(c, -22, -268, 85, '#ffffff', '#f5dce6'))
      // beanie dome
      c.save()
      c.beginPath()
      c.arc(0, 135, 255, Math.PI, 0)
      c.closePath()
      c.fillStyle = grad(c, -80, -35, 310, '#7ed1ff', '#3f95d6')
      c.fill()
      c.clip()
      c.fillStyle = '#ffe066'
      c.fillRect(-280, -35, 560, 52)
      for (const x of [-175, -85, 0, 85, 175]) dot(c, x, -10, 16, '#ff6b86')
      c.restore()
      // ribbed cuff
      c.fillStyle = '#ff7b94'
      c.beginPath()
      c.roundRect(-275, 105, 550, 128, 52)
      c.fill()
      for (let x = -205; x <= 205; x += 68) strokeLine(c, [[x, 125], [x, 215]], 'rgba(255,255,255,0.35)', 14)
    },
  },
  Щ: {
    word: 'ЩЕНЯ',
    highlight: 0,
    draw: (c) => {
      // floppy puppy ears
      oval(c, -205, 10, 82, 165, '#a6683c', 0.25)
      oval(c, 205, 10, 82, 165, '#a6683c', -0.25)
      // head
      oval(c, 0, 20, 215, 205, grad(c, -55, -55, 250, '#ffe3b3', '#e0a967'))
      // cute eye patch
      oval(c, -82, -20, 72, 62, '#b87646', -0.2)
      // snout & happy tongue
      oval(c, 0, 112, 105, 78, '#fff7eb')
      oval(c, 0, 178, 34, 48, '#ff7d99')
      eye(c, -82, -18, 25)
      eye(c, 82, -18, 25)
      cheek(c, -142, 58, 28, 16)
      cheek(c, 142, 58, 28, 16)
      oval(c, 0, 78, 36, 24, '#452e22')
      smile(c, -26, 115, 28, 9)
      smile(c, 26, 115, 28, 9)
    },
  },
  Ь: {
    word: 'ОЛЕНЬ',
    highlight: 4,
    draw: (c) => {
      // antlers
      for (const s of [-1, 1]) {
        strokeLine(c, [[s * 65, -135], [s * 125, -295]], '#9c663b', 24)
        strokeLine(c, [[s * 95, -215], [s * 185, -245]], '#9c663b', 20)
        strokeLine(c, [[s * 105, -255], [s * 55, -310]], '#9c663b', 18)
        oval(c, s * 175, -105, 68, 38, '#d4955e', s * -0.4)
        oval(c, s * 175, -105, 42, 20, '#f5c4cc', s * -0.4)
      }
      // reindeer head
      oval(c, 0, 50, 175, 195, grad(c, -45, -40, 220, '#e0a268', '#b0713c'))
      oval(c, 0, 130, 118, 86, '#fae2c3')
      eye(c, -72, 10, 24)
      eye(c, 72, 10, 24)
      cheek(c, -120, 68, 26, 15)
      cheek(c, 120, 68, 26, 15)
      dot(c, 0, 95, 36, '#ef4c5e')
      shine(c, -12, 84, 12, 8)
      smile(c, 0, 125, 36, 9)
    },
  },
  Ю: {
    word: 'ЮРТА',
    highlight: 0,
    draw: (c) => {
      // conical roof
      fillPoly(c, [[-295, -15], [0, -245], [295, -15]], grad(c, -60, -140, 320, '#fff7e6', '#e8d7bd'))
      // crown ring on top
      oval(c, 0, -238, 65, 22, '#e8685a')
      // cylindrical wall
      c.fillStyle = '#fffaf0'
      c.fillRect(-265, -15, 530, 245)
      // decorative folk band
      c.fillStyle = '#5ebae6'
      c.fillRect(-265, -15, 530, 48)
      for (let x = -220; x <= 220; x += 55) fillPoly(c, [[x, -8], [x + 20, 9], [x, 26], [x - 20, 9]], '#ffe26a')
      // arched door
      c.fillStyle = '#e8685a'
      c.beginPath()
      c.roundRect(-78, 65, 156, 165, [68, 68, 0, 0])
      c.fill()
      strokeLine(c, [[0, 65], [0, 230]], '#a83c32', 10)
      dot(c, -22, 155, 10, '#ffe26a')
      dot(c, 22, 155, 10, '#ffe26a')
      // grass ground
      oval(c, 0, 245, 315, 42, '#8de08b')
    },
  },
  Я: { word: 'ЯБЛУКО', highlight: 0, draw: fromOutline(7) },
}

// English examples for the Latin alphabet share the existing toy artwork.
const picture = (word: string, index: number): LetterCard => ({
  word,
  highlight: 0,
  draw: fromOutline(index),
})

const latinArt: Record<string, LetterCard> = {
  A: picture('APPLE', 7),
  B: picture('BEAR', 28),
  C: picture('CAT', 27),
  D: picture('DUCK', 29),
  E: picture('ELEPHANT', 48),
  F: picture('FISH', 8),
  G: picture('GUITAR', 99),
  H: picture('HOUSE', 15),
  I: { ...ukrainianArt.І, word: 'IGLOO' },
  J: picture('JEWEL', 12),
  K: picture('KITE', 100),
  L: picture('LION', 70),
  M: picture('MOON', 14),
  N: {
    word: 'NEST',
    highlight: 0,
    draw(c) {
      oval(c, 0, 34, 302, 137, '#985436')
      for (const x of [-145, 140, 0]) {
        oval(c, x, -55, 86, 124, grad(c, -25, -45, 170, '#d4fafb', '#67c7d3'), x / 470)
        for (const y of [-110, -64, -40]) dot(c, x + 26 * Math.sin(y), y, 10, '#4499ae')
      }
      oval(c, 0, 100, 301, 144, vgrad(c, -30, 240, '#f2b154', '#ac5d35'))
      for (let i = -2; i <= 2; i++) {
        const x = i * 102
        strokeLine(c, [[x - 72, 40], [x + 50, 85]], '#d7833d', 22)
        strokeLine(c, [[x - 46, 148], [x + 49, 113]], '#ffc46a', 18)
      }
    },
  },
  O: picture('OWL', 64),
  P: picture('PENGUIN', 50),
  Q: {
    word: 'QUEEN',
    highlight: 0,
    draw(c) {
      oval(c, 0, 70, 254, 231, '#9a533f')
      oval(c, 0, 76, 189, 176, '#ffd2a1')
      for (const side of [-1, 1]) {
        oval(c, side * 118, -44, 146, 70, '#b66742', side * 0.6)
        dot(c, side * 198, 153, 26, '#ffdc62')
      }
      face(c, 0, 112, 1.14)
      c.translate(0, -159)
      c.scale(0.57, 0.5)
      fromOutline(16)(c)
    },
  },
  R: picture('ROCKET', 25),
  S: picture('SUN', 89),
  T: picture('TURTLE', 31),
  U: picture('UMBRELLA', 91),
  V: {
    word: 'VOLCANO',
    highlight: 0,
    draw(c) {
      for (const [x, y, r] of [[-88, -229, 54], [78, -258, 67], [0, -208, 72]])
        dot(c, x, y, r, '#b5a3bc')
      oval(c, 0, 216, 324, 46, '#8ac879')
      fillPoly(c, [[-310, 211], [-113, -119], [100, -119], [302, 211]], '#ae6b54')
      fillPoly(c, [[-178, -9], [-113, -128], [100, -128], [196, 30], [66, -43], [11, 40], [-57, -37]], '#fa5f34')
      oval(c, -5, -120, 107, 25, '#ffce4b')
      for (const x of [-164, 162]) dot(c, x, -167, 22, '#ff8344')
      face(c, 0, 116, 0.88)
    },
  },
  W: picture('WHALE', 30),
  X: {
    word: 'XYLOPHONE',
    highlight: 0,
    draw(c) {
      for (const y of [-58, 90]) strokeLine(c, [[-300, y], [300, y]], '#925436', 31)
      const colors = ['#ef6063', '#ff9843', '#ffd548', '#79d271', '#59bce6', '#9779da']
      colors.forEach((color, i) => {
        const x = -240 + i * 96, h = 189 - 17 * i
        strokeLine(c, [[x, 20 - h], [x, 20 + h]], color, 83)
        for (const y of [-58, 90]) dot(c, x, y, 12, '#fff6cf')
      })
      strokeLine(c, [[-203, -273], [202, -167]], '#aa6844', 24)
      dot(c, 203, -167, 53, '#db5480')
      shine(c, 184, -186, 15, 9)
    },
  },
  Y: { ...ukrainianArt.Й, word: 'YOGURT' },
  Z: {
    word: 'ZEBRA',
    highlight: 0,
    draw(c) {
      const ink = '#423d54'
      for (const side of [-1, 1]) {
        oval(c, side * 161, -179, 69, 132, ink, side * 0.62)
        oval(c, side * 161, -179, 39, 87, '#ffadb6', side * 0.62)
      }
      oval(c, 0, -186, 91, 144, ink)
      oval(c, 0, 11, 216, 246, ink)
      oval(c, 0, 11, 199, 230, '#fffaf2')
      for (const side of [-1, 1]) {
        fillPoly(c, [[side * 28, -223], [side * 99, -202], [side * 44, -75]], ink)
        fillPoly(c, [[side * 203, -52], [side * 202, 9], [side * 125, -16]], ink)
        eye(c, side * 83, 3, 27)
      }
      oval(c, 0, 157, 170, 110, '#60586c')
      for (const x of [-66, 66]) oval(c, x, 138, 19, 24, '#312d40')
      smile(c, 0, 164, 46, 12, '#fffaf2')
    },
  },
}

export const alphabetArt: Record<string, LetterCard> = { ...ukrainianArt, ...latinArt }

// Renders the cartoon alphabet sticker beside the letter without colliding with strokes or settings stitch.
export function drawAlphabetCard(
  c: Ctx,
  label: string,
  board: { w: number; h: number },
  celebrating: boolean,
  scale = 1,
) {
  const card = alphabetArt[label]
  if (!card) return
  const pad = 68
  let cx: number, cy: number, r: number
  if (board.w > board.h * 1.15) {
    const left = -board.w / 2 + pad
    const space = Math.max(160, -350 - left)
    r = Math.min(126, Math.max(82, space * 0.44))
    cx = left + space / 2
    cy = -18
  } else if (board.h > board.w * 1.15) {
    const top = -board.h / 2 + pad
    const space = Math.max(160, -365 - top)
    r = Math.min(114, Math.max(78, space * 0.43))
    cx = 0
    cy = top + space / 2
  } else {
    r = 84
    cx = -board.w / 2 + pad + r + 10
    cy = -board.h / 2 + pad + r + 10
  }

  c.save()
  c.translate(cx, cy)
  // Soft sticker shadow + creamy round medallion
  c.save()
  c.shadowColor = celebrating ? 'rgba(240,168,48,0.42)' : 'rgba(138,100,72,0.22)'
  c.shadowBlur = (celebrating ? 26 : 16) * scale
  c.shadowOffsetY = 6 * scale
  dot(c, 0, 0, r, '#fffdf7')
  c.restore()

  c.beginPath()
  c.arc(0, 0, r, 0, tau)
  c.strokeStyle = celebrating ? '#f5b83d' : '#ecd9bf'
  c.lineWidth = celebrating ? 10 : 7
  c.stroke()

  // Cartoon illustration inside medallion
  c.save()
  c.translate(0, -r * 0.1)
  const s = (r * 0.66) / 360
  c.scale(s, s)
  card.draw(c)
  c.restore()

  // Word pill below the illustration with the target letter highlighted
  const fontSize = Math.round(r * 0.25)
  c.font = `700 ${fontSize}px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif`
  const word = card.word
  const pillW = Math.min(r * 2.1, c.measureText(word).width + fontSize * 1.15)
  const pillH = fontSize * 1.55
  const pillY = r * 0.78
  c.fillStyle = celebrating ? '#e2f7e8' : '#fff7ea'
  c.strokeStyle = celebrating ? '#72c997' : '#e6cfb3'
  c.lineWidth = 4
  c.beginPath()
  c.roundRect(-pillW / 2, pillY - pillH / 2, pillW, pillH, pillH / 2)
  c.fill()
  c.stroke()

  c.textBaseline = 'middle'
  c.textAlign = 'left'
  const totalW = c.measureText(word).width
  let x = -totalW / 2
  for (let i = 0; i < word.length; i++) {
    const ch = word[i]
    c.fillStyle = i === card.highlight ? '#2b8a66' : '#6b5348'
    c.fillText(ch, x, pillY + 1)
    x += c.measureText(ch).width
  }
  c.restore()
}
