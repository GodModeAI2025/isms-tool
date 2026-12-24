import { zipSync } from 'fflate'
import { unpackZip } from './unpack.js'
self.onmessage = (e) => {
  const { files, zip } = e.data
  try {
    if (zip) {
      const list = unpackZip(zip)
      self.postMessage({ bytes: list }, [...new Set(list.map((f) => f.data.buffer))])
      return
    }
    const mapping = Object.fromEntries(
      files.map(({ name, data, store }) => [name, store ? [data, { level: 0 }] : data])
    )
    const bytes = zipSync(mapping, { level: 6 })
    self.postMessage({ bytes }, [bytes.buffer])
  } catch {
    self.postMessage({
      error: zip
        ? 'Die ZIP-Datei ist beschädigt, zu groß, neu gepackt oder kein Prüfpaket.'
        : 'Das ZIP-Paket ließ sich nicht zusammenstellen.'
    })
  }
}
