import { inflateSync, strFromU8 } from 'fflate'
import { MB } from './codec.js'

const need = (ok) => {
  if (!ok) throw new Error('Die ZIP-Datei ist nicht eindeutig lesbar.')
}
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1
  return n
})
function crc(data) {
  let c = -1
  for (let i = 0; i < data.length; i++) c = table[(c ^ data[i]) & 255] ^ (c >>> 8)
  return ~c >>> 0
}
// Zeitstempel und Besitzer. Andere Zusatzfelder können für fremde Programme Name oder Größe ersetzen.
const harmless = [0x000a, 0x5455, 0x5855, 0x7855, 0x7875]

function inflate(data, size) {
  const out = () => ({ out: new Uint8Array(size + 1) })
  let open = false
  try {
    inflateSync(data.subarray(0, -1), out())
  } catch {
    open = true
  }
  // Käme der Datenstrom ohne sein letztes Byte aus, läge dahinter Platz für eine versteckte Datei.
  need(open)
  return inflateSync(data, out())
}

// Manche Programme entpacken von vorn nach den lokalen Köpfen, andere nach dem Inhaltsverzeichnis am Ende.
// Angenommen wird nur, was auf beiden Wegen dieselben Dateien ergibt. Doppelte Namen bleiben erhalten.
export function unpackZip(zip) {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.length)
  const u16 = (at) => view.getUint16(at, true),
    u32 = (at) => view.getUint32(at, true)
  const same = (a, b, n) => {
    for (let i = 0; i < n; i++) need(view.getUint8(a + i) === view.getUint8(b + i))
  }
  const extras = (at, length) => {
    const stop = at + length
    while (at < stop) {
      need(harmless.includes(u16(at)))
      at += 4 + u16(at + 2)
    }
    need(at === stop)
  }
  const end = zip.length - 22
  need(u32(end) === 0x06054b50)
  const start = u32(end + 16)
  const list = []
  let at = start,
    next = 0,
    size = 0
  while (at < end) {
    need(u32(at) === 0x02014b50 && u32(at + 42) === next && u32(next) === 0x04034b50)
    const flags = u16(at + 8),
      method = u16(at + 10),
      full = u32(at + 24),
      length = u16(at + 28)
    // Kennzeichen, Verfahren, Zeit, CRC, beide Größen und Namenslänge stehen in beiden Köpfen gleich.
    same(at + 8, next + 6, 22)
    same(at + 46, next + 30, length)
    need(!(flags & ~0x0806) && (method === 0 || method === 8) && !u16(at + 32))
    extras(at + 46 + length, u16(at + 30))
    extras(next + 30 + length, u16(next + 28))
    const from = next + 30 + length + u16(next + 28)
    next = from + u32(at + 20)
    size += full
    need(next <= start && list.length < 8000 && size <= 200 * MB)
    list.push({
      name: strFromU8(zip.subarray(at + 46, at + 46 + length), !(flags & 0x0800)),
      data: zip.subarray(from, next),
      method,
      full,
      sum: u32(at + 16)
    })
    at += 46 + length + u16(at + 30)
  }
  need(next === start && at === end && u32(end + 12) === end - start)
  need(u16(end + 8) === list.length && u16(end + 10) === list.length)
  return list.map(({ name, data, method, full, sum }) => {
    if (method) data = inflate(data, full)
    need(data.length === full && crc(data) === sum)
    return { name, data }
  })
}
