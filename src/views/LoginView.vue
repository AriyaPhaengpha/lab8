<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useUiStore } from '../stores/ui.js'
import AppIcon from '../components/AppIcon.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()
const email = ref('demo@example.com')
const password = ref('123456')
const showPassword = ref(false)

function submitLogin() {
  if (!auth.login(email.value, password.value)) return
  const redirect = route.query.redirect
  const destination = typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect : '/dashboard'
  ui.push(`ยินดีต้อนรับ ${auth.user.name}`)
  router.replace(destination)
}
</script>

<template>
  <section class="login-wrap">
    <div class="login-hero">
      <div class="hero-badge"><AppIcon name="wallet" :size="30" /></div>
      <h1>Personal Expense Tracker</h1>
      <p>จดรายรับ–รายจ่ายได้ง่าย ๆ เห็นภาพรวมการเงินของคุณในที่เดียว</p>
      <ul class="hero-points">
        <li><AppIcon name="trending-up" :size="17" />สรุปยอดรายเดือนอัตโนมัติ</li>
        <li><AppIcon name="folder" :size="17" /> แยกหมวดหมู่รายจ่ายให้ดูง่าย</li>
        <li><AppIcon name="search" :size="17" /> ค้นหา/กรองตามเดือนและปี พ.ศ.</li>
      </ul>
    </div>
    <div class="panel login-card">
      <h2>เข้าสู่ระบบ</h2>
      <form class="form-stack" @submit.prevent="submitLogin">
        <label class="field">
          <span>อีเมล</span>
          <input v-model.trim="email" type="email" autocomplete="username" placeholder="name@example.com" required />
        </label>
        <label class="field">
          <span>รหัสผ่าน</span>
          <div class="password-wrap">
            <input v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" required />
            <button class="show-pass" type="button" :aria-pressed="showPassword" @click="showPassword = !showPassword">{{ showPassword ? 'ซ่อน' : 'แสดง' }}</button>
          </div>
        </label>
        <div v-if="auth.error" class="alert error" role="alert">{{ auth.error }}</div>
        <button class="button primary full-width" type="submit">เข้าสู่ระบบ</button>
      </form>
      <div class="demo-box">
        <p>อีเมล:<code>demo@example.com</code></p>
        <p>รหัสผ่าน:<code>123456</code></p>
      </div>
    </div>
  </section>
</template>
