import { createReadStream, openSync, closeSync } from 'node:fs'
import { spawn, spawnSync } from 'node:child_process'
import { pipeline } from 'node:stream/promises'
import * as zlib from 'node:zlib'
import { decompress } from './zstd-js.mjs'

function detect() {
  if (zlib.createZstdDecompress) return 'native'
  const works = (cmd, args) => spawnSync(cmd, args,
    { stdio: 'ignore', windowsHide: true }).status === 0
  if (works('zstd', ['--version'])) return ['zstd', '-dc']
  const commands = process.platform === 'win32' ? ['py', 'python', 'python3'] : ['python3', 'python']
  for (const cmd of commands) {
    for (const library of ['compression.zstd', 'zstandard']) {
      // Resolve the launcher once rather than starting it for every file.
      const args = library === 'compression.zstd' ? ['-I','-S','-c'] : ['-I','-c']
      const setup = 'import sys, ' + library + ' as z'
      const probe = spawnSync(cmd, [...args, setup + '; print(sys.executable)'],
        { windowsHide: true, encoding: 'utf8' })
      if (probe.status === 0) return [probe.stdout.trim(), ...args,
        setup + '; import shutil; shutil.copyfileobj(z.open(sys.stdin.buffer,"rb"),sys.stdout.buffer,262144)']
    }
  }
  return 'js'
}

let decoder
export async function archive(file, onLine, method = decoder ??= detect()) {
  async function consume(chunks) {
    const tail = []
    for await (const data of chunks) {
      let start = 0, end
      while ((end = data.indexOf(10, start)) !== -1) {
        const line = data.subarray(start, end)
        onLine(tail.length ? Buffer.concat([...tail, line]) : line)
        tail.length = 0
        start = end + 1
      }
      if (start < data.length) tail.push(Buffer.from(data.subarray(start)))
    }
    if (tail.length) onLine(Buffer.concat(tail))
  }
  try {
    if (method === 'native' || method === 'js') {
      const source = createReadStream(file, { highWaterMark: 256 * 1024 })
      await pipeline(source, method === 'js' ? decompress : zlib.createZstdDecompress({ chunkSize: 256 * 1024 }), consume)
    } else {
      // Pass an open file as stdin. Neither shell quoting nor a temporary copy is needed.
      const fd = openSync(file, 'r')
      let child
      try {
        child = spawn(method[0], method.slice(1), { stdio: [fd,'pipe','ignore'], windowsHide: true })
      } finally { closeSync(fd) }
      const finished = new Promise((resolve, reject) => {
        child.once('error', reject)
        child.once('close', code => code === 0 ? resolve() : reject(new Error('decoder exit ' + code)))
      })
      await Promise.all([consume(child.stdout), finished])
    }
  } catch (cause) {
    throw new Error('Cannot decode .jsonl.zst with ' + (Array.isArray(method) ? 'external decoder' : method) +
      '. Check the archive or install zstd.', { cause })
  }
}
