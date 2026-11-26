<script setup>
import AppIcon from '../components/AppIcon.vue'
</script>
<template>
  <section class="panel not-found">
    <div class="nf-emoji" aria-hidden="true"><AppIcon name="compass" :size="52" /></div>
    <h1>404 — ไม่พบหน้าที่คุณต้องการ</h1>
    <p class="muted">โปรดตรวจสอบ URL หรือลองกลับไปหน้าแรก</p>
    <RouterLink class="button primary" to="/">กลับหน้าแรก</RouterLink>
  </section>
</template>
