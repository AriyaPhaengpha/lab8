// Dependency-free REST Mock API for classroom/demo use.
// Use `npm run dev` to launch this server together with Vite.
import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dataFile = process.env.MOCK_API_DATA_FILE || resolve(__dirname, 'db.json')
const port = Number(process.env.MOCK_API_PORT ?? 3001)
const host = '127.0.0.1'
const categories = {
  income: ['เงินเดือน', 'เงินค่าขนม', 'รายได้เสริม', 'ของขวัญ', 'อื่น ๆ'],
  expense: ['อาหาร', 'เดินทาง', 'การศึกษา', 'ช้อปปิ้ง', 'บิลและค่าใช้จ่าย', 'สุขภาพ', 'อื่น ๆ'],
}

function dateISO(offsetDays) {
  const date = new Date()
  date.setDate(date.getDate() - offsetDays)
  const pad = (x) => String(x).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function seed() {
  const examples = [
    { title: 'เงินค่าขนม', amount: 3000, type: 'income', category: 'เงินค่าขนม', date: dateISO(0), note: 'ตัวอย่างข้อมูลสำหรับเริ่มต้น' },
    { title: 'อาหารกลางวัน', amount: 85, type: 'expense', category: 'อาหาร', date: dateISO(0), note: '' },
    { title: 'ค่าเดินทาง', amount: 45, type: 'expense', category: 'เดินทาง', date: dateISO(1), note: '' },
    { title: 'ขายของออนไลน์', amount: 400, type: 'income', category: 'รายได้เสริม', date: dateISO(2), note: '' },
    { title: 'ซื้ออุปกรณ์เรียน', amount: 220, type: 'expense', category: 'การศึกษา', date: dateISO(3), note: '' },
  ]
  return { transactions: examples.map((entry) => ({ id: randomUUID(), ...entry, createdAt: new Date().toISOString() })) }
}

async function getDb() {
  try {
    const contents = await readFile(dataFile, 'utf8')
    const parsed = JSON.parse(contents)
    if (!Array.isArray(parsed.transactions)) throw new Error('Invalid database structure')
    return parsed
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    const initial = seed()
    await saveDb(initial)
    return initial
  }
}
async function saveDb(db) {
  await mkdir(dirname(dataFile), { recursive: true })
  const tmp = `${dataFile}.${process.pid}.tmp`
  await writeFile(tmp, JSON.stringify(db, null, 2), 'utf8')
  await rename(tmp, dataFile)
}
function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const d = new Date(year, month - 1, day)
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day
}
function parseItem(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const { title, amount, type, category, date, note = '' } = value
  if (typeof title !== 'string' || title.trim().length < 1 || title.trim().length > 80) return null
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0 || amount > 1000000000) return null
  if (!['income', 'expense'].includes(type) || !categories[type].includes(category)) return null
  if (!isDate(date) || Number(date.slice(0, 4)) < 1900 || typeof note !== 'string' || note.length > 200) return null
  return { title: title.trim(), amount, type, category, date, note: note.trim() }
}
function json(res, status, data) {
  if (status === 204) {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' })
    return res.end()
  }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' })
  res.end(JSON.stringify(data))
}
async function readBody(req) {
  let raw = ''
  for await (const chunk of req) {
    raw += chunk.toString('utf8')
    if (Buffer.byteLength(raw, 'utf8') > 1024 * 1024) {
      const error = new Error('Payload too large')
      error.status = 413
      throw error
    }
  }
  try { return JSON.parse(raw) } catch {
    const error = new Error('JSON ไม่ถูกต้อง')
    error.status = 400
    throw error
  }
}

// Serialize write operations so rapid requests do not overwrite each other.
let queue = Promise.resolve()
function serialize(action) {
  const current = queue.then(action)
  queue = current.catch(() => {})
  return current
}

async function handler(req, res) {
  try {
    if (req.method === 'OPTIONS') return json(res, 204, null)
    const pathname = new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname
    if (pathname === '/api/health' && req.method === 'GET') return json(res, 200, { status: 'ok' })
    const isCollection = pathname === '/api/transactions'
    const itemMatch = /^\/api\/transactions\/([^/]+)$/.exec(pathname)
    if (!isCollection && !itemMatch) return json(res, 404, { message: 'ไม่พบ API endpoint' })
    const id = itemMatch ? decodeURIComponent(itemMatch[1]) : null

    if (isCollection && req.method === 'GET') {
      const db = await getDb()
      return json(res, 200, db.transactions)
    }
    if (itemMatch && req.method === 'GET') {
      const db = await getDb()
      const item = db.transactions.find((it) => String(it.id) === id)
      return item ? json(res, 200, item) : json(res, 404, { message: 'ไม่พบรายการ' })
    }
    if (isCollection && req.method === 'POST') {
      const payload = parseItem(await readBody(req))
      if (!payload) return json(res, 400, { message: 'ข้อมูลรายการไม่ถูกต้อง' })
      const item = await serialize(async () => {
        const db = await getDb()
        const newItem = { id: randomUUID(), ...payload, createdAt: new Date().toISOString() }
        db.transactions.push(newItem)
        await saveDb(db)
        return newItem
      })
      return json(res, 201, item)
    }
    if (itemMatch && req.method === 'PUT') {
      const payload = parseItem(await readBody(req))
      if (!payload) return json(res, 400, { message: 'ข้อมูลรายการไม่ถูกต้อง' })
      const item = await serialize(async () => {
        const db = await getDb()
        const idx = db.transactions.findIndex((it) => String(it.id) === id)
        if (idx < 0) return null
        const updated = { ...db.transactions[idx], ...payload }
        db.transactions[idx] = updated
        await saveDb(db)
        return updated
      })
      return item ? json(res, 200, item) : json(res, 404, { message: 'ไม่พบรายการ' })
    }
    if (itemMatch && req.method === 'DELETE') {
      const deleted = await serialize(async () => {
        const db = await getDb()
        const idx = db.transactions.findIndex((it) => String(it.id) === id)
        if (idx < 0) return null
        const [removed] = db.transactions.splice(idx, 1)
        await saveDb(db)
        return removed
      })
      return deleted ? json(res, 200, deleted) : json(res, 404, { message: 'ไม่พบรายการ' })
    }
    return json(res, 405, { message: 'HTTP method ไม่รองรับ' })
  } catch (error) {
    console.error('Mock API error:', error)
    return json(res, error.status || 500, { message: error.status ? error.message : 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์' })
  }
}

const server = http.createServer(handler)
server.listen(port, host, async () => {
  try {
    await getDb()
    const address = server.address()
    console.log(`Mock REST API ready: http://${host}:${address.port}/api/transactions`)
  } catch (error) {
    console.error('Cannot initialize mock database:', error)
    process.exitCode = 1
    server.close()
  }
})
server.on('error', (error) => { console.error('Cannot start API server:', error.message); process.exitCode = 1 })
