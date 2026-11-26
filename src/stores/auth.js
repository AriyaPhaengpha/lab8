import { defineStore } from 'pinia'

const STORAGE_KEY = 'lab8-expense-session'
const DEMO_EMAIL = 'demo@example.com'
const DEMO_PASSWORD = '123456'

function initialUser() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (saved?.id === 'demo-user' && saved?.email === DEMO_EMAIL) return saved
  } catch {
  }
  return null
}

export const useAuthStore = defineStore('auth', {
  state: () => ({ user: initialUser(), error: '' }),
  getters: {
    isAuthenticated: (state) => Boolean(state.user),
  },
  actions: {
    login(email, password) {
      this.error = ''
      if (email.trim().toLowerCase() !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
        this.error = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
        return false
      }
      this.user = { id: 'demo-user', name: 'นักศึกษาทดลอง', email: DEMO_EMAIL }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.user)) } catch {}
      return true
    },
    logout() {
      this.user = null
      this.error = ''
      try { localStorage.removeItem(STORAGE_KEY) } catch {}
    },
  },
})
