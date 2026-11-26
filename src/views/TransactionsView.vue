<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import ThaiDatePicker from '../components/ThaiDatePicker.vue'
import { useTransactionsStore } from '../stores/transactions.js'
import { useUiStore } from '../stores/ui.js'
import {
  categories, categoryIcon, formatBaht, formatThaiDate, isValidDate, todayISO, thaiMonths, BE_OFFSET,
} from '../utils/format.js'

const store = useTransactionsStore()
const ui = useUiStore()
const search = ref('')
const typeFilter = ref('all')
const yearFilter = ref('')
const monthFilter = ref('')
const formOpen = ref(false)
const editingId = ref(null)
const formError = ref('')
const deletingId = ref(null)
const formKey = ref(0)
const form = reactive({ title: '', amount: '', type: 'expense', category: 'อาหาร', date: todayISO(), note: '' })

const yearOptions = computed(() => {
  const years = new Set([new Date().getFullYear()])
  for (const item of store.items) {
    const y = Number(item.date.slice(0, 4))
    if (y) years.add(y)
  }
  return [...years].sort((a, b) => b - a)
})
const filteredItems = computed(() => store.items.filter((item) => {
  const matchesText = `${item.title} ${item.category} ${item.note}`.toLocaleLowerCase('th-TH').includes(search.value.trim().toLocaleLowerCase('th-TH'))
  const matchesType = typeFilter.value === 'all' || item.type === typeFilter.value
  const matchesYear = !yearFilter.value || item.date.slice(0, 4) === yearFilter.value
  const matchesMonth = !monthFilter.value || item.date.slice(5, 7) === monthFilter.value
  return matchesText && matchesType && matchesYear && matchesMonth
}))
const shownIncome = computed(() => filteredItems.value.filter((i) => i.type === 'income').reduce((s, i) => s + i.amount, 0))
const shownExpense = computed(() => filteredItems.value.filter((i) => i.type === 'expense').reduce((s, i) => s + i.amount, 0))
const hasFilter = computed(() => Boolean(search.value || typeFilter.value !== 'all' || yearFilter.value || monthFilter.value))
const categoryOptions = computed(() => categories[form.type])

function clearFilters() {
  search.value = ''
  typeFilter.value = 'all'
  yearFilter.value = ''
  monthFilter.value = ''
}
function resetForm() {
  Object.assign(form, { title: '', amount: '', type: 'expense', category: 'อาหาร', date: todayISO(), note: '' })
  editingId.value = null
  formError.value = ''
  formKey.value++
}
function openCreate() { resetForm(); formOpen.value = true }
function openEdit(item) {
  editingId.value = item.id
  const type = item.type
  const category = categories[type].includes(item.category) ? item.category : categories[type][0]
  Object.assign(form, { title: item.title, amount: item.amount, type, category, date: item.date, note: item.note })
  formError.value = ''
  formKey.value++
  formOpen.value = true
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
function closeForm() { formOpen.value = false; resetForm() }
watch(() => form.type, (type) => {
  if (!categories[type].includes(form.category)) form.category = categories[type][0]
})

function validate() {
  const amount = Number(form.amount)
  if (!form.title.trim() || form.title.trim().length > 80) return 'กรุณาระบุชื่อรายการไม่เกิน 80 ตัวอักษร'
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000000) return 'จำนวนเงินต้องมากกว่า 0 และไม่เกิน 1,000,000,000 บาท'
  if (!['income', 'expense'].includes(form.type) || !categories[form.type].includes(form.category)) return 'กรุณาเลือกประเภทและหมวดหมู่ให้ถูกต้อง'
  if (!isValidDate(form.date)) return 'กรุณาระบุวันที่ที่ถูกต้อง (วัน เดือน ปี)'
  if (form.note.length > 200) return 'หมายเหตุต้องไม่เกิน 200 ตัวอักษร'
  return ''
}
async function submitForm() {
  if (store.saving) return
  formError.value = validate()
  if (formError.value) return
  const payload = { title: form.title.trim(), amount: Number(form.amount), type: form.type, category: form.category, date: form.date, note: form.note.trim() }
  const isCreate = editingId.value === null
  const saved = isCreate ? await store.createItem(payload) : await store.updateItem(editingId.value, payload)
  if (saved) {
    closeForm()
    ui.push(isCreate ? 'เพิ่มรายการเรียบร้อยแล้ว' : 'บันทึกการแก้ไขเรียบร้อยแล้ว')
  } else {
    formError.value = store.error || 'บันทึกไม่สำเร็จ'
  }
}
async function removeItem(item) {
  if (store.saving || deletingId.value !== null) return
  if (!window.confirm(`ยืนยันการลบรายการ "${item.title}" ?`)) return
  deletingId.value = item.id
  try {
    const ok = await store.deleteItem(item.id)
    ui.push(ok ? 'ลบรายการแล้ว' : (store.error || 'ลบไม่สำเร็จ'), ok ? 'success' : 'error')
  } finally { deletingId.value = null }
}

onMounted(() => { store.fetchAll() })
</script>

<template>
  <section class="page-title-row">
    <div><h1>รายการรายรับ–รายจ่าย</h1><p class="muted">เพิ่ม แก้ไข ลบ และค้นหารายการได้ในหน้าเดียว</p></div>
    <button class="button primary" type="button" @click="formOpen ? closeForm() : openCreate()">{{ formOpen ? 'ปิดฟอร์ม' : '+ เพิ่มรายการ' }}</button>
  </section>

  <section v-if="formOpen" class="panel form-panel" aria-label="ฟอร์มข้อมูลรายการ">
    <h2>{{ editingId === null ? 'เพิ่มรายการใหม่' : 'แก้ไขรายการ' }}</h2>
    <form class="form-grid" @submit.prevent="submitForm">
      <div class="type-switch full" role="radiogroup" aria-label="ประเภทรายการ">
        <button type="button" role="radio" :aria-checked="form.type === 'expense'" :class="['expense', { active: form.type === 'expense' }]" @click="form.type = 'expense'"><AppIcon name="arrow-down" :size="16" /> รายจ่าย</button>
        <button type="button" role="radio" :aria-checked="form.type === 'income'" :class="['income', { active: form.type === 'income' }]" @click="form.type = 'income'"><AppIcon name="arrow-up" :size="16" /> รายรับ</button>
      </div>
      <label class="field wide"><span>ชื่อรายการ *</span><input v-model="form.title" maxlength="80" placeholder="ตัวอย่าง: ค่าอาหารกลางวัน" required /></label>
      <label class="field"><span>จำนวนเงิน (บาท) *</span><input v-model="form.amount" type="number" inputmode="decimal" min="0.01" max="1000000000" step="0.01" placeholder="0.00" required /></label>
      <label class="field"><span>หมวดหมู่ *</span><select v-model="form.category"><option v-for="category in categoryOptions" :key="category" :value="category">{{ category }}</option></select></label>
      <ThaiDatePicker :key="formKey" v-model="form.date" label="วันที่" class="wide" />
      <label class="field full"><span>หมายเหตุ (ไม่บังคับ)</span><textarea v-model="form.note" rows="2" maxlength="200" placeholder="รายละเอียดเพิ่มเติม"></textarea></label>
      <div v-if="formError" class="alert error full" role="alert">{{ formError }}</div>
      <div class="button-row full"><button class="button primary" type="submit" :disabled="store.saving">{{ store.saving ? 'กำลังบันทึก...' : (editingId === null ? 'บันทึกรายการ' : 'บันทึกการแก้ไข') }}</button><button class="button" type="button" @click="closeForm">ยกเลิก</button></div>
    </form>
  </section>

  <div v-if="store.error && !formOpen" class="alert error" role="alert">{{ store.error }} <button class="button small" type="button" @click="store.fetchAll()">ลองโหลดใหม่</button></div>
  <section class="panel">
    <div class="section-heading"><h2>รายการทั้งหมด</h2><span class="muted small-text">พบ {{ filteredItems.length }} รายการ</span></div>
    <div class="filter-row">
      <label class="field filter-search"><span>ค้นหา</span><input v-model="search" placeholder="ค้นหาชื่อ หมวดหมู่ หรือหมายเหตุ" /></label>
      <label class="field"><span>ประเภท</span><select v-model="typeFilter"><option value="all">ทั้งหมด</option><option value="income">รายรับ</option><option value="expense">รายจ่าย</option></select></label>
      <label class="field"><span>เดือน</span>
        <select v-model="monthFilter"><option value="">ทุกเดือน</option><option v-for="(name, index) in thaiMonths" :key="name" :value="String(index + 1).padStart(2, '0')">{{ name }}</option></select>
      </label>
      <label class="field"><span>ปี (พ.ศ.)</span>
        <select v-model="yearFilter"><option value="">ทุกปี</option><option v-for="y in yearOptions" :key="y" :value="String(y)">{{ y + BE_OFFSET }}</option></select>
      </label>
    </div>
    <div class="filter-summary">
      <span class="pill income">รับ {{ formatBaht(shownIncome) }}</span>
      <span class="pill expense">จ่าย {{ formatBaht(shownExpense) }}</span>
      <button v-if="hasFilter" class="link-button" type="button" @click="clearFilters">ล้างตัวกรอง</button>
    </div>
    <p v-if="store.loading" role="status" class="muted">กำลังโหลดรายการ...</p>
    <div v-else-if="filteredItems.length === 0" class="empty-state">ไม่พบรายการที่ตรงกับเงื่อนไข</div>
    <div v-else class="table-scroll">
      <table class="data-table">
        <thead><tr><th>วันที่</th><th>รายการ</th><th>ประเภท</th><th>หมวดหมู่</th><th class="amount-col">จำนวนเงิน</th><th class="actions-col">จัดการ</th></tr></thead>
        <tbody>
          <tr v-for="item in filteredItems" :key="item.id">
            <td class="nowrap">{{ formatThaiDate(item.date) }}</td>
            <td><strong>{{ item.title }}</strong><small v-if="item.note" class="cell-note">{{ item.note }}</small></td>
            <td><span class="type-chip" :class="item.type">{{ item.type === 'income' ? 'รายรับ' : 'รายจ่าย' }}</span></td>
            <td><span class="cat-label"><AppIcon :name="categoryIcon(item.category)" :size="16" /> {{ item.category }}</span></td>
            <td class="amount-col nowrap" :class="item.type === 'income' ? 'positive' : 'negative'">{{ item.type === 'income' ? '+' : '-' }}{{ formatBaht(item.amount) }}</td>
            <td class="actions-col nowrap"><button class="button small" type="button" :disabled="store.saving" @click="openEdit(item)">แก้ไข</button> <button class="button small danger" type="button" :disabled="store.saving" @click="removeItem(item)">{{ deletingId === item.id ? 'กำลังลบ...' : 'ลบ' }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
