const memoryFiles = new Map<string, string>()

export const readFile = async (filePath: string): Promise<string> => {
  const value = memoryFiles.get(filePath)
  if (value === undefined) {
    const err = new Error(`ENOENT: ${filePath}`) as NodeJS.ErrnoException
    err.code = 'ENOENT'
    throw err
  }
  return value
}

export const writeFile = async (
  filePath: string,
  contents: string,
): Promise<void> => {
  memoryFiles.set(filePath, contents)
}

export const rename = async (
  oldPath: string,
  newPath: string,
): Promise<void> => {
  const value = memoryFiles.get(oldPath)
  if (value === undefined) {
    const err = new Error(`ENOENT: ${oldPath}`) as NodeJS.ErrnoException
    err.code = 'ENOENT'
    throw err
  }
  memoryFiles.set(newPath, value)
  memoryFiles.delete(oldPath)
}

export const unlink = async (filePath: string): Promise<void> => {
  memoryFiles.delete(filePath)
}

export const mkdir = async (): Promise<void> => undefined
