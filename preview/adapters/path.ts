export const join = (...parts: string[]): string =>
  parts.filter(Boolean).join('/').replace(/\/+/g, '/')

export const dirname = (filePath: string): string => {
  const normalized = filePath.replace(/\\/g, '/')
  const idx = normalized.lastIndexOf('/')
  return idx <= 0 ? '/' : normalized.slice(0, idx)
}

export default { join, dirname }

