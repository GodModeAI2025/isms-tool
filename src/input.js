export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
export const isId = (s) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s)
export function ensure(yes, message, field = '') {
  if (!yes) throw Object.assign(new Error(message), { field })
}
export const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export const plain = (x) =>
  !!x && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype
// Steuer- und Richtungszeichen in fremden Angaben sichtbar machen. Alte Bestände dürfen sie enthalten.
// Die Verbinder U+200C und U+200D bleiben, sonst zerfallen manche Schriften und Emojis. Ebenso weiche
// Trennzeichen (U+00AD), die beim Kopieren aus Word oder PDF mitkommen und nichts umkehren.
export const reveal = (t, lines = false) =>
  String(t ?? '').replace(/(?![\u00ad\u200c\u200d])[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, (c) =>
    lines && /[\t\r\n]/.test(c)
      ? c
      : '[U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + ']'
  )
export const safeString = (v, m = 200) =>
  typeof v === 'string' &&
  v.length <= m &&
  // Steuerzeichen und Richtungswechsel in Formularen und Importen ausschließen.
  // eslint-disable-next-line no-control-regex
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v)
