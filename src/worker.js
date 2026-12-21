import { zipSync } from 'fflate'
self.onmessage = (e) => {
  try {
    const { files } = e.data
    const mapping = Object.fromEntries(
      files.map(({ name, data, store }) => [name, store ? [data, { level: 0 }] : data])
    )
    const bytes = zipSync(mapping, { level: 6 })
    self.postMessage({ bytes }, [bytes.buffer])
  } catch {
    self.postMessage({ error: 'Das ZIP-Paket ließ sich nicht zusammenstellen.' })
  }
}
