// Cross-platform launcher for both Vite and the bundled local REST API.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const processes = []
let stopping = false

function run(args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit', env: process.env })
  processes.push(child)
  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.error(`A development service stopped (${signal || code}). Stopping the other service.`)
      stop(code || 1)
    }
  })
  child.on('error', (error) => { console.error(error.message); stop(1) })
}
function stop(exitCode = 0) {
  if (stopping) return
  stopping = true
  for (const child of processes) {
    if (!child.killed) child.kill()
  }
  process.exitCode = exitCode
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

run([resolve(root, 'mock-api/server.mjs')])
run([resolve(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1'])
