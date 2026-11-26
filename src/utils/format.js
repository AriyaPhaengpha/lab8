
export const BE_OFFSET = 543
export const thaiMonths = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
]
export const thaiMonthsShort = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
]

const pad = (n) => String(n).padStart(2, '0')
export function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate()
}
export function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false
  const [y, m, d] = value.split('-').map(Number)
  if (y < 1900) return false
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}
export function toISO(year, month, day) {
  return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`
}
export function parseISO(value) {
  if (!isValidDate(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  return { year, month, day }
}

export function todayISO() {
  const date = new Date()
  return toISO(date.getFullYear(), date.getMonth() + 1, date.getDate())
}
export function monthISO() {
  return todayISO().slice(0, 7)
}
export function formatThaiDate(value) {
  const parts = parseISO(String(value || ''))
  if (!parts) return '-'
  return `${parts.day} ${thaiMonthsShort[parts.month - 1]} ${parts.year + BE_OFFSET}`
}
export function formatThaiDateLong(value) {
  const parts = parseISO(String(value || ''))
  if (!parts) return '-'
  return `${parts.day} ${thaiMonths[parts.month - 1]} ${parts.year + BE_OFFSET}`
}
export function formatThaiMonth(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value || ''))
  if (!match) return '-'
  const month = Number(match[2])
  if (month < 1 || month > 12) return '-'
  return `${thaiMonths[month - 1]} ${Number(match[1]) + BE_OFFSET}`
}


export function formatBaht(value) {
  const amount = Number(value)
  return new Intl.NumberFormat('th-TH', {
    style: 'currency', currency: 'THB', minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

export const categories = {
  income: ['เงินเดือน', 'เงินค่าขนม', 'รายได้เสริม', 'ของขวัญ', 'อื่น ๆ'],
  expense: ['อาหาร', 'เดินทาง', 'การศึกษา', 'ช้อปปิ้ง', 'บิลและค่าใช้จ่าย', 'สุขภาพ', 'อื่น ๆ'],
}

export const categoryIcons = {
  'เงินเดือน': 'briefcase',
  'เงินค่าขนม': 'wallet',
  'รายได้เสริม': 'zap',
  'ของขวัญ': 'gift',
  'อาหาร': 'coffee',
  'เดินทาง': 'navigation',
  'การศึกษา': 'book',
  'ช้อปปิ้ง': 'bag',
  'บิลและค่าใช้จ่าย': 'file',
  'สุขภาพ': 'heart',
  'อื่น ๆ': 'more',
}

export function categoryIcon(name) {
  return categoryIcons[name] || 'more'
}
