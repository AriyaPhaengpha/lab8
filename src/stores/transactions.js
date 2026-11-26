import { defineStore } from 'pinia'
import { transactionsApi } from '../services/transactionsApi.js'

function sortNewest(items) {
  return [...items].sort((a, b) => {
    const byDate = String(b.date) < String(a.date) ? -1 : String(b.date) > String(a.date) ? 1 : 0
    return byDate || String(b.id).localeCompare(String(a.id))
  })
}

function normalize(item) {
  return {
    id: String(item.id),
    title: String(item.title || ''),
    amount: Number(item.amount) || 0,
    type: item.type === 'income' ? 'income' : 'expense',
    category: String(item.category || 'อื่น ๆ'),
    date: String(item.date || ''),
    note: String(item.note || ''),
  }
}

export const useTransactionsStore = defineStore('transactions', {
  state: () => ({ items: [], loading: false, saving: false, loaded: false, error: '' }),
  getters: {
    incomeTotal: (state) => state.items.filter((i) => i.type === 'income').reduce((sum, i) => sum + i.amount, 0),
    expenseTotal: (state) => state.items.filter((i) => i.type === 'expense').reduce((sum, i) => sum + i.amount, 0),
  },
  actions: {
    async fetchAll() {
      this.loading = true
      this.error = ''
      try {
        const result = await transactionsApi.getAll()
        if (!Array.isArray(result)) throw new Error('ข้อมูล API ไม่ใช่รายการที่ถูกต้อง')
        this.items = sortNewest(result.filter((item) => item && item.id != null).map(normalize))
        this.loaded = true
      } catch (error) {
        this.error = error.message
        this.loaded = false
      } finally {
        this.loading = false
      }
    },
    async createItem(payload) {
      this.saving = true
      this.error = ''
      try {
        const result = await transactionsApi.create(payload)
        if (result?.id == null) throw new Error('API ไม่ส่งรหัสรายการกลับมา')
        this.items = sortNewest([...this.items, normalize(result)])
        return true
      } catch (error) {
        this.error = error.message
        return false
      } finally {
        this.saving = false
      }
    },
    async updateItem(id, payload) {
      this.saving = true
      this.error = ''
      try {
        const result = await transactionsApi.update(id, payload)
        if (result?.id == null) throw new Error('API ไม่ส่งข้อมูลที่แก้ไขกลับมา')
        this.items = sortNewest(this.items.map((item) => item.id === String(id) ? normalize(result) : item))
        return true
      } catch (error) {
        this.error = error.message
        return false
      } finally {
        this.saving = false
      }
    },
    async deleteItem(id) {
      this.saving = true
      this.error = ''
      try {
        await transactionsApi.remove(id)
        this.items = this.items.filter((item) => item.id !== String(id))
        return true
      } catch (error) {
        this.error = error.message
        return false
      } finally {
        this.saving = false
      }
    },
    clear() {
      this.items = []
      this.loaded = false
      this.loading = false
      this.error = ''
    },
  },
})
