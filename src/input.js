export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
export const isId = (s) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s)
export function ensure(yes, message, field = '') {
  if (!yes) throw Object.assign(new Error(message), { field })
}
export const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export const plain = (x) =>
  !!x && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype
export const safeString = (v, m = 200) =>
  typeof v === 'string' &&
  v.length <= m &&
  // Steuerzeichen und Richtungswechsel in Formularen und Importen ausschließen.
  // eslint-disable-next-line no-control-regex
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v)
