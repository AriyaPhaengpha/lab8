<script setup>
import { computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import AppIcon from '../components/AppIcon.vue'
import { useTransactionsStore } from '../stores/transactions.js'
import {
  categoryIcon, formatBaht, formatThaiDate, formatThaiMonth, monthISO, thaiMonthsShort, BE_OFFSET,
} from '../utils/format.js'
const auth = useAuthStore()
const store = useTransactionsStore()
const thisMonth = computed(() => monthISO())
const monthTitle = computed(() => formatThaiMonth(thisMonth.value))
const monthlyItems = computed(() => store.items.filter((item) => item.date.startsWith(thisMonth.value)))
const monthlyIncome = computed(() => monthlyItems.value.filter((item) => item.type === 'income').reduce((s, i) => s + i.amount, 0))
const monthlyExpense = computed(() => monthlyItems.value.filter((item) => item.type === 'expense').reduce((s, i) => s + i.amount, 0))
const balance = computed(() => store.incomeTotal - store.expenseTotal)
const recentItems = computed(() => store.items.slice(0, 5))
const categoryStats = computed(() => {
  const categoryAmounts = new Map()
  for (const item of monthlyItems.value) {
    if (item.type !== 'expense') continue
    categoryAmounts.set(item.category, (categoryAmounts.get(item.category) || 0) + item.amount)
  }
  return [...categoryAmounts.entries()]
    .map(([name, amount]) => ({ name, amount, percent: monthlyExpense.value ? amount / monthlyExpense.value * 100 : 0 }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
})

const trend = computed(() => {
  const now = new Date()
  const months = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    months.push({ key, label: thaiMonthsShort[d.getMonth()], year: d.getFullYear() + BE_OFFSET, income: 0, expense: 0 })
  }
  for (const item of store.items) {
    const m = months.find((x) => item.date.startsWith(x.key))
    if (m) m[item.type] += item.amount
  }
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]))
  return months.map((m) => ({ ...m, incomeH: m.income / max * 100, expenseH: m.expense / max * 100 }))
})
const savingRate = computed(() => (monthlyIncome.value > 0
  ? Math.max(0, Math.round((monthlyIncome.value - monthlyExpense.value) / monthlyIncome.value * 100))
  : 0))

onMounted(() => { store.fetchAll() })
</script>

<template>
  <section class="page-title-row">
    <div><h1>ภาพรวมการเงิน</h1><p class="muted">สรุปรายรับและรายจ่ายของคุณ · {{ monthTitle }}</p></div>
    <RouterLink class="button primary" to="/transactions">+ จัดการรายการ</RouterLink>
  </section>
  <div v-if="store.error" class="alert error" role="alert">
    {{ store.error }} <button class="button small" type="button" @click="store.fetchAll()">ลองอีกครั้ง</button>
  </div>
  <p v-if="store.loading" class="muted" role="status">กำลังโหลดข้อมูล...</p>
  <section class="balance-hero">
    <div>
      <span class="hero-label">ยอดคงเหลือทั้งหมด</span>
      <strong class="hero-amount" :class="{ negative: balance < 0 }">{{ formatBaht(balance) }}</strong>
      <small>รายรับทั้งหมด − รายจ่ายทั้งหมด</small>
    </div>
    <div class="hero-side">
      <span>เดือนนี้เก็บได้</span>
      <strong>{{ savingRate }}%</strong>
      <div class="hero-bar"><div :style="{ width: `${savingRate}%` }"></div></div>
    </div>
  </section>

  <div class="stat-grid">
    <article class="panel stat-card income"><span class="stat-icon"><AppIcon name="arrow-up" :size="22" /></span><div><span>รายรับเดือนนี้</span><strong class="positive">{{ formatBaht(monthlyIncome) }}</strong><small>{{ monthTitle }}</small></div></article>
    <article class="panel stat-card expense"><span class="stat-icon"><AppIcon name="arrow-down" :size="22" /></span><div><span>รายจ่ายเดือนนี้</span><strong class="negative">{{ formatBaht(monthlyExpense) }}</strong><small>{{ monthTitle }}</small></div></article>
    <article class="panel stat-card"><span class="stat-icon"><AppIcon name="hash" :size="22" /></span><div><span>จำนวนรายการเดือนนี้</span><strong>{{ monthlyItems.length }} รายการ</strong><small>ทั้งหมด {{ store.items.length }} รายการ</small></div></article>
  </div>
  <section class="panel">
    <div class="section-heading"><h2>แนวโน้ม 6 เดือนล่าสุด</h2>
      <span class="legend"><i class="dot income"></i>รายรับ <i class="dot expense"></i>รายจ่าย</span></div>
    <div class="bar-chart" role="img" aria-label="กราฟแท่งเปรียบเทียบรายรับและรายจ่าย 6 เดือนล่าสุด">
      <div v-for="m in trend" :key="m.key" class="bar-col" :title="`${m.label} ${m.year}: รับ ${formatBaht(m.income)} / จ่าย ${formatBaht(m.expense)}`">
        <div class="bars">
          <div class="bar income" :style="{ height: `${m.incomeH}%` }"></div>
          <div class="bar expense" :style="{ height: `${m.expenseH}%` }"></div>
        </div>
        <span class="bar-label">{{ m.label }}</span>
      </div>
    </div>
  </section>
  <div class="dashboard-columns">
    <section class="panel">
      <div class="section-heading"><h2>รายการล่าสุด</h2><RouterLink to="/transactions">ดูทั้งหมด</RouterLink></div>
      <div v-if="!store.loading && recentItems.length === 0" class="empty-state">ยังไม่มีรายการ ลองเพิ่มรายรับหรือรายจ่ายรายการแรก</div>
      <ul v-else class="recent-list">
        <li v-for="item in recentItems" :key="item.id" class="recent-row">
          <span class="cat-icon" :class="item.type" aria-hidden="true"><AppIcon :name="categoryIcon(item.category)" :size="20" /></span>
          <div class="recent-main"><strong>{{ item.title }}</strong><small>{{ formatThaiDate(item.date) }} · {{ item.category }}</small></div>
          <strong :class="item.type === 'income' ? 'positive' : 'negative'">{{ item.type === 'income' ? '+' : '-' }}{{ formatBaht(item.amount) }}</strong>
        </li>
      </ul>
    </section>
    <section class="panel">
      <div class="section-heading"><h2>รายจ่ายตามหมวดหมู่</h2><span class="muted small-text">{{ monthTitle }}</span></div>
      <div v-if="categoryStats.length === 0" class="empty-state">เดือนนี้ยังไม่มีรายการรายจ่าย</div>
      <div v-for="category in categoryStats" :key="category.name" class="category-line">
        <div class="category-top"><span class="cat-label"><AppIcon :name="categoryIcon(category.name)" :size="16" /> {{ category.name }}</span><strong>{{ formatBaht(category.amount) }}</strong></div>
        <div class="progress-track"><div class="progress-fill" :style="{ width: `${category.percent}%` }"></div></div>
      </div>
    </section>
  </div>
</template>
