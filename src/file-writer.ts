import { mkdir, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export type WriteCallback = (error?: unknown) => void

interface QueuedWrite {
  callbacks: WriteCallback[]
  data: unknown
  path: string
}

let tempSeq = 0

async function atomicRename(tmpPath: string, targetPath: string): Promise<void> {
  const maxAttempts = 3
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await rename(tmpPath, targetPath)
      return
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? (err as { code?: unknown }).code
          : undefined
      // Retry transient Windows file-lock errors briefly.
      if ((code === 'EPERM' || code === 'EBUSY') && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 25 * attempt))
        continue
      }
      throw err
    }
  }
}

/**
 * Serialized, coalescing, atomic async JSON writer backed by Node built-ins.
 * - Pending consecutive writes to the same path coalesce into the latest payload.
 * - Each flush writes to a sibling temp file and atomically renames over the target
 *   so an interrupted or failed write leaves the previous file intact.
 */
export default class FileWriter {
  public writing = false

  private _queue: QueuedWrite[] = []

  private _draining = false

  private _drainWaiters: Array<() => void> = []

  public drain = (): Promise<void> => {
    if (!this._draining && this._queue.length === 0) {
      return Promise.resolve()
    }
    if (!this._draining) {
      void this._continueWriting()
    }
    return new Promise<void>((resolve) => {
      this._drainWaiters.push(resolve)
    })
  }

  public write = (
    filePath: string,
    data: unknown,
    callback?: WriteCallback,
  ): void => {
    const tail = this._queue[this._queue.length - 1]
    if (tail && tail.path === filePath) {
      tail.data = data
      if (callback) tail.callbacks.push(callback)
    } else {
      this._queue.push({
        callbacks: callback ? [callback] : [],
        data,
        path: filePath,
      })
    }
    void this._continueWriting()
  }

  private _continueWriting = async (): Promise<void> => {
    if (this._draining) return
    this._draining = true
    this.writing = true
    try {
      while (this._queue.length > 0) {
        const { callbacks, data, path: filePath } = this._queue.shift()!
        let error: unknown
        let tmpPath: string | undefined
        try {
          await mkdir(dirname(filePath), { recursive: true })
          const pid =
            typeof process !== 'undefined' && typeof process.pid === 'number'
              ? process.pid
              : 0
          tempSeq += 1
          tmpPath = `${filePath}.${pid}.${tempSeq}.tmp`
          await writeFile(tmpPath, JSON.stringify(data), 'utf8')
          await atomicRename(tmpPath, filePath)
          tmpPath = undefined
        } catch (err) {
          error = err
          if (tmpPath) {
            try {
              await unlink(tmpPath)
            } catch {
              // Ignore cleanup failures for best-effort temp file removal.
            }
          }
        }
        for (const callback of callbacks) {
          try {
            callback(error)
          } catch (callbackError) {
            console.error(
              callbackError instanceof Error
                ? callbackError.stack
                : callbackError,
            )
          }
        }
      }
    } finally {
      this._draining = false
      this.writing = false
      const waiters = this._drainWaiters
      this._drainWaiters = []
      for (const resolve of waiters) {
        resolve()
      }
    }
  }
}
