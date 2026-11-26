<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import { useTransactionsStore } from './stores/transactions.js'
import { useUiStore } from './stores/ui.js'
import AppIcon from './components/AppIcon.vue'
const router = useRouter()
const auth = useAuthStore()
const transactions = useTransactionsStore()
const ui = useUiStore()
const initial = computed(() => (auth.user?.name || '?').charAt(0))
function logout() {
  transactions.clear()
  auth.logout()
  router.replace('/login')
  ui.push('ออกจากระบบเรียบร้อยแล้ว', 'info')
}
</script>

<template>
  <div class="app-shell">
    <header class="site-header">
      <div class="header-inner container">
        <RouterLink class="brand" :to="auth.isAuthenticated ? '/dashboard' : '/login'">
          <span class="brand-logo" aria-hidden="true"><AppIcon name="wallet" :size="18" /></span>
          <span>Expense Tracker</span>
        </RouterLink>
        <nav v-if="auth.isAuthenticated" class="site-nav" aria-label="เมนูหลัก">
          <RouterLink to="/dashboard"><AppIcon name="dashboard" :size="16" /> ภาพรวม</RouterLink>
          <RouterLink to="/transactions"><AppIcon name="list" :size="16" /> รายการเงิน</RouterLink>
          <RouterLink to="/profile"><AppIcon name="user" :size="16" /> โปรไฟล์</RouterLink>
          <button class="link-button" type="button" @click="logout"><AppIcon name="logout" :size="16" /> ออกจากระบบ</button>
        </nav>
      </div>
    </header>
    <main class="container page-content">
      <RouterView />
    </main>
    <div class="toast-host" aria-live="polite">
      <TransitionGroup name="toast">
        <div v-for="toast in ui.toasts" :key="toast.id" class="toast" :class="toast.type" role="status">
          <AppIcon :name="toast.type === 'success' ? 'check-circle' : toast.type === 'error' ? 'alert' : 'info'" :size="18" />
          <span>{{ toast.message }}</span>
          <button type="button" class="toast-close" aria-label="ปิด" @click="ui.dismiss(toast.id)"><AppIcon name="x" :size="16" /></button>
        </div>
      </TransitionGroup>
    </div>
  </div>
</template>
