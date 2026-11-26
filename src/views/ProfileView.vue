<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useTransactionsStore } from '../stores/transactions.js'
import { useUiStore } from '../stores/ui.js'
import AppIcon from '../components/AppIcon.vue'

const auth = useAuthStore()
const transactions = useTransactionsStore()
const ui = useUiStore()
const router = useRouter()
const initial = computed(() => (auth.user?.name || '?').charAt(0))
function logout() {
  transactions.clear()
  auth.logout()
  router.replace('/login')
  ui.push('ออกจากระบบเรียบร้อยแล้ว', 'info')
}
</script>
<template>
  <section class="page-title-row"><div><h1>ข้อมูลผู้ใช้งาน</h1></div></section>
  <div class="panel profile-panel">
    <div class="avatar" aria-hidden="true">{{ initial }}</div>
    <div class="profile-info"><h2>{{ auth.user?.name }}</h2><p class="muted">{{ auth.user?.email }}</p></div>
    <div class="profile-actions"><button class="button danger" type="button" @click="logout"><AppIcon name="logout" :size="16" /> ออกจากระบบ</button></div>
  </div>
</template>
