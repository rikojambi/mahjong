// Generator ikon murni Node: tidak memakai dependency atau aset eksternal.
// Menghasilkan PNG RGBA (192, 512, dan maskable 512) secara deterministik.
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')

const CRC_TABLE = new Int32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[n] = c | 0
}

function crc32(buffer) {
  let crc = -1
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ -1) >>> 0
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0)
  return Buffer.concat([length, typeBytes, data, checksum])
}

function encodePng(width, height, pixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // color type: RGBA
  header[10] = 0 // compression
  header[11] = 0 // filter
  header[12] = 0 // interlace

  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0 // filter: none
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  return Buffer.concat([
    signature,
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0))
  ])
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value))
}

function hex(color) {
  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16)
  ]
}

function mix(a, b, amount) {
  const t = clamp01(amount)
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ]
}

function blend(pixels, index, color, alpha) {
  const amount = clamp01(alpha)
  pixels[index] = pixels[index] * (1 - amount) + color[0] * amount
  pixels[index + 1] = pixels[index + 1] * (1 - amount) + color[1] * amount
  pixels[index + 2] = pixels[index + 2] * (1 - amount) + color[2] * amount
  pixels[index + 3] = 255
}

// Jarak bertanda ke persegi panjang bersudut bulat (negatif = di dalam).
function roundedRectDistance(px, py, x0, y0, x1, y1, radius) {
  const cx = Math.max(x0 + radius, Math.min(px, x1 - radius))
  const cy = Math.max(y0 + radius, Math.min(py, y1 - radius))
  return Math.hypot(px - cx, py - cy) - radius
}

function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax
  const dy = by - ay
  const lengthSquared = dx * dx + dy * dy
  const t = lengthSquared === 0 ? 0 : clamp01(((px - ax) * dx + (py - ay) * dy) / lengthSquared)
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

function drawIcon(size, maskable) {
  const pixels = Buffer.alloc(size * size * 4)
  const emerald = hex('#0f766e')
  const deep = hex('#032b26')
  const glowColor = hex('#34d399')
  const shadowColor = hex('#021714')
  const ivoryTop = hex('#ffffff')
  const ivoryBottom = hex('#dfe9e2')
  const edgeColor = hex('#b9cdc3')
  const glyphColor = hex('#065f46')
  const accentColor = hex('#c28a21')

  const inset = maskable ? 0.28 : 0.22
  const tileX0 = size * inset
  const tileX1 = size * (1 - inset)
  const tileY0 = size * (maskable ? 0.26 : 0.19)
  const tileY1 = size * (maskable ? 0.74 : 0.81)
  const radius = size * (maskable ? 0.07 : 0.09)
  const tileWidth = tileX1 - tileX0
  const tileHeight = tileY1 - tileY0
  const stroke = Math.min(tileWidth, tileHeight) * 0.085
  const shadowBlur = size * 0.035

  const glyph = [
    [0.28, 0.74, 0.28, 0.27],
    [0.28, 0.27, 0.5, 0.55],
    [0.5, 0.55, 0.72, 0.27],
    [0.72, 0.27, 0.72, 0.74]
  ]

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4
      const nx = x / size
      const ny = y / size

      // Latar emerald dengan gradient dan cahaya lembut di kiri atas.
      const gradientAmount = clamp01(ny * 0.78 + nx * 0.22)
      let color = mix(emerald, deep, gradientAmount)
      const glow = Math.max(
        0,
        1 - Math.hypot((x - size * 0.32) / (size * 0.75), (y - size * 0.26) / (size * 0.75))
      )
      color = mix(color, glowColor, glow * glow * 0.22)
      blend(pixels, index, color, 1)

      // Bayangan tipis di bawah ubin.
      const shadowDistance = roundedRectDistance(
        x - size * 0.006,
        y - size * 0.022,
        tileX0,
        tileY0,
        tileX1,
        tileY1,
        radius
      )
      const shadowAlpha = clamp01(0.5 - shadowDistance / shadowBlur) * 0.26
      if (shadowAlpha > 0) blend(pixels, index, shadowColor, shadowAlpha)

      // Badan ubin putih dengan gradasi dan tepian halus.
      const distance = roundedRectDistance(x, y, tileX0, tileY0, tileX1, tileY1, radius)
      const tileAlpha = clamp01(0.5 - distance / 1.4)
      if (tileAlpha <= 0) continue

      const innerY = clamp01((y - tileY0) / tileHeight)
      const tileColor = mix(ivoryTop, ivoryBottom, innerY * 0.85)
      blend(pixels, index, tileColor, tileAlpha)
      const edgeAlpha = clamp01((distance + size * 0.012) / (size * 0.012)) * 0.45
      if (edgeAlpha > 0) blend(pixels, index, edgeColor, edgeAlpha * tileAlpha)

      // Huruf "M" bergaya goresan, digambar tanpa font.
      let glyphDistance = Number.POSITIVE_INFINITY
      for (const [ax, ay, bx, by] of glyph) {
        glyphDistance = Math.min(
          glyphDistance,
          segmentDistance(
            x,
            y,
            tileX0 + ax * tileWidth,
            tileY0 + ay * tileHeight,
            tileX0 + bx * tileWidth,
            tileY0 + by * tileHeight
          )
        )
      }
      const glyphAlpha = clamp01((stroke * 0.5 + 1.2 - glyphDistance) / 2.4) * tileAlpha
      if (glyphAlpha > 0) blend(pixels, index, glyphColor, glyphAlpha)

      // Garis aksen kecil di bawah huruf.
      const underlineDistance = segmentDistance(
        x,
        y,
        tileX0 + 0.38 * tileWidth,
        tileY0 + 0.82 * tileHeight,
        tileX0 + 0.62 * tileWidth,
        tileY0 + 0.82 * tileHeight
      )
      const underlineAlpha = clamp01((stroke * 0.16 + 1 - underlineDistance) / 2) * tileAlpha
      if (underlineAlpha > 0) blend(pixels, index, accentColor, underlineAlpha * 0.9)
    }
  }

  return encodePng(size, size, pixels)
}

mkdirSync(OUT_DIR, { recursive: true })
const outputs = [
  ['icon-192.png', drawIcon(192, false)],
  ['icon-512.png', drawIcon(512, false)],
  ['maskable-512.png', drawIcon(512, true)]
]

for (const [name, buffer] of outputs) {
  const path = resolve(OUT_DIR, name)
  writeFileSync(path, buffer)
  console.log(`${name}: ${buffer.length} bytes`)
}
