import { pt, type Point } from './math'

// Each continuous pen stroke is a polyline. Coordinates use the same centred
// 1,000-unit square as the outlines. Positive y points down the page.
function line(...xy: number[]) {
  const points: Point[] = []
  for (let i = 0; i < xy.length; i += 2) points.push(pt(xy[i], xy[i + 1]))
  return points
}
function arc(x: number, y: number, rx: number, ry: number, from: number, to: number) {
  const n = Math.ceil(Math.abs(to - from) / 6)
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + (to - from) * i / n) * Math.PI) / 180
    return pt(x + rx * Math.cos(a), y + ry * Math.sin(a))
  })
}
const left = line(-210, -310, -210, 310)
const right = line(210, -310, 210, 310)
const c = arc(25, 0, 270, 310, -43, -317)
const y = line(-210, -310, -210, 310, 210, -310, 210, 310)
const sh = line(-300, -310, -300, 310, 300, 310, 300, -310)
const letters: Record<string, Point[][]> = {
  А: [line(-250, 310, 0, -310, 250, 310), line(-162, 90, 162, 90)],
  Б: [[...line(190, -310, -210, -310, -210, 310), ...arc(60, 150, 165, 160, 90, -90), pt(-210, -10)]],
  В: [[...line(-210, 310, -210, -310), ...arc(40, -155, 160, 155, -90, 90), pt(-210)],
      [pt(-210), ...arc(45, 155, 185, 155, -90, 90), pt(-210, 310)]],
  Г: [line(-200, 310, -200, -310, 210, -310)],
  Ґ: [line(-200, 310, -200, -215, 210, -215, 210, -355)],
  Д: [line(-235, 240, -135, -310, 190, -310, 190, 240), line(-320, 355, -320, 240, 300, 240, 300, 355)],
  Е: [line(210, -310, -210, -310, -210, 310, 210, 310), line(-210, 0, 145, 0)],
  Є: [c, line(-245, 0, 115, 0)],
  Ж: [line(-320, -310, 0, 0, -320, 310), line(0, -310, 0, 310), line(320, -310, 0, 0, 320, 310)],
  З: [[...arc(-25, -155, 215, 155, -148, 90), ...arc(-25, 155, 240, 155, -90, 150)]],
  И: [y],
  І: [line(0, -310, 0, 310)],
  Ї: [arc(-100, -300, 33, 33, 0, 360), arc(100, -300, 33, 33, 0, 360), line(0, -160, 0, 320)],
  Й: [line(-210, -180, -210, 330, 210, -180, 210, 330), arc(0, -355, 125, 86, 180, 0)],
  К: [left, line(220, -310, -210, 15, 240, 310)],
  Л: [line(-260, 310, -105, -310, 210, -310, 210, 310)],
  М: [line(-295, 310, -295, -310, 0, 100, 295, -310, 295, 310)],
  Н: [left, right, line(-210, 0, 210, 0)],
  О: [arc(0, 0, 260, 310, -90, 270)],
  П: [line(-210, 310, -210, -310, 210, -310, 210, 310)],
  Р: [[...line(-210, 310, -210, -310), ...arc(35, -130, 195, 180, -90, 90), pt(-210, 50)]],
  С: [c],
  Т: [line(-255, -310, 255, -310), line(0, -310, 0, 310)],
  У: [line(-245, -310, 25, 95), [pt(240, -310), ...arc(-145, 150, 155, 160, 23, 124)]],
  Ф: [arc(0, 0, 300, 200, -90, 270), line(0, -350, 0, 350)],
  Х: [line(-240, -310, 240, 310), line(240, -310, -240, 310)],
  Ц: [line(-220, -310, -220, 240, 275, 240, 275, 355), line(190, -310, 190, 240)],
  Ч: [[pt(-215, -310), ...arc(-55, -90, 160, 160, 180, 90), pt(210, 35)], right],
  Ш: [sh, line(0, -310, 0, 310)],
  Щ: [line(-300, -310, -300, 235, 345, 235, 345, 350), line(-20, -310, -20, 235), line(260, -310, 260, 235)],
  Ь: [[...left, ...arc(40, 135, 195, 175, 90, -90), pt(-210, -40)]],
  Ю: [line(-330, -310, -330, 310), line(-330, 0, -105, 0), arc(115, 0, 220, 310, 180, 540)],
  Я: [[...line(215, 310, 215, -310), ...arc(-30, -140, 195, 170, -90, -270), pt(215, 30)], line(-25, 30, -235, 310)],
}

export const alphabet = Object.entries(letters).map(([label, strokes]) => ({ label, strokes }))

// Share the stroke geometry for matching capitals, keeping the labels in
// their own scripts for the picker and the illustrated word cards.
const latin: Record<string, Point[][]> = {
  A: letters.А,
  B: letters.В,
  C: letters.С,
  D: [[...line(-210, 310, -210, -310), ...arc(-40, 0, 280, 310, -90, 90), pt(-210, 310)]],
  E: letters.Е,
  F: [line(-210, 310, -210, -310, 210, -310), line(-210, -20, 130, -20)],
  G: [[...arc(15, 0, 270, 310, -43, -360), pt(20, 0)]],
  H: letters.Н,
  I: [line(-155, -310, 155, -310), line(0, -310, 0, 310), line(-155, 310, 155, 310)],
  J: [line(-80, -310, 250, -310), [pt(115, -310), ...arc(-55, 130, 170, 180, 0, 180)]],
  K: letters.К,
  L: [line(-195, -310, -195, 310, 220, 310)],
  M: letters.М,
  N: [line(-210, 310, -210, -310, 210, 310, 210, -310)],
  O: letters.О,
  P: letters.Р,
  Q: [...letters.О, line(75, 125, 285, 335)],
  R: [...letters.Р, line(15, 50, 240, 310)],
  S: [[...arc(0, -155, 210, 155, -25, -270), ...arc(0, 155, 225, 155, -90, 155).slice(1)]],
  T: letters.Т,
  U: [[pt(-220, -310), ...arc(0, 100, 220, 210, 180, 0), pt(220, -310)]],
  V: [line(-245, -310, 0, 310, 245, -310)],
  W: [line(-320, -310, -155, 310, 0, -120, 155, 310, 320, -310)],
  X: letters.Х,
  Y: [line(-240, -310, 0, 20, 240, -310), line(0, 20, 0, 310)],
  Z: [line(-220, -310, 220, -310, -220, 310, 220, 310)],
}

export const alphabets = {
  ukrainian: alphabet,
  latin: Object.entries(latin).map(([label, strokes]) => ({ label, strokes })),
}
