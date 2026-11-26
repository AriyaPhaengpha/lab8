import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:net'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
function availablePort() {
  return new Promise((resolve, reject) => {
    const s = createServer()
    s.once('error', reject)
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => resolve(port))
    })
  })
}

async function startServer(port, dbFile) {
  const child = spawn(process.execPath, [resolve(root, 'mock-api/server.mjs')], {
    cwd: root, env: { ...process.env, MOCK_API_PORT: String(port), MOCK_API_DATA_FILE: dbFile }, stdio: ['ignore', 'pipe', 'pipe'],
  })
  let log = ''
  child.stderr.on('data', (b) => { log += b.toString() })
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw new Error(`Server exited: ${log}`)
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/health`)
      if (response.ok) return child
    } catch {}
    await sleep(50)
  }
  child.kill()
  throw new Error(`Mock REST server timeout: ${log}`)
}

test('GET, POST, PUT, DELETE and validation work', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lab8-api-'))
  const port = await availablePort()
  let child
  try {
    child = await startServer(port, join(dir, 'db.json'))
    const url = `http://127.0.0.1:${port}/api/transactions`
    let response = await fetch(url)
    assert.equal(response.status, 200)
    const seeded = await response.json()
    assert.equal(seeded.length, 5)

    const item = { title: 'ค่าทดสอบ', amount: 123.45, type: 'expense', category: 'อาหาร', date: '2026-11-24', note: 'API test' }
    response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) })
    assert.equal(response.status, 201)
    const created = await response.json()
    assert.ok(created.id)
    assert.equal(created.amount, 123.45)

    response = await fetch(`${url}/${created.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...item, amount: 321 }) })
    assert.equal(response.status, 200)
    assert.equal((await response.json()).amount, 321)

    response = await fetch(url)
    assert.equal((await response.json()).length, 6)

    response = await fetch(`${url}/${created.id}`, { method: 'DELETE' })
    assert.equal(response.status, 200)
    response = await fetch(`${url}/${created.id}`)
    assert.equal(response.status, 404)

    response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...item, amount: -2 }) })
    assert.equal(response.status, 400)
  } finally {
    child?.kill()
    await rm(dir, { recursive: true, force: true })
  }
})
