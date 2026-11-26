
const configuredUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
const baseUrl = configuredUrl || '/api'
const missingProductionApi = import.meta.env.PROD && !configuredUrl

async function request(path, options = {}) {
  if (missingProductionApi) {
    throw new Error('ยังไม่ได้ตั้งค่า VITE_API_BASE_URL (URL ของ MockAPI.io) ก่อน Build/Deploy')
  }
  let response
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    })
  } catch {
    throw new Error('เชื่อมต่อ API ไม่สำเร็จ กรุณาตรวจสอบว่าเซิร์ฟเวอร์ทำงานอยู่')
  }

  const body = await response.text()
  let data = null
  try { data = body ? JSON.parse(body) : null } catch { /* non-JSON server response */ }
  if (!response.ok) {
    const message = typeof data?.message === 'string' ? data.message : `API ผิดพลาด (HTTP ${response.status})`
    throw new Error(message)
  }
  return data
}

export const transactionsApi = {
  getAll: () => request('/transactions'),
  create: (payload) => request('/transactions', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => request(`/transactions/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => request(`/transactions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}
