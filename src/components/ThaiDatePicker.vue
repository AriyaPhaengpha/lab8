<script setup>
import { computed, watch, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import {
  BE_OFFSET, thaiMonths, daysInMonth, parseISO, toISO, todayISO, formatThaiDateLong,
} from '../utils/format.js'

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: 'วันที่' },
  required: { type: Boolean, default: true },
})
const emit = defineEmits(['update:modelValue'])

const initial = parseISO(props.modelValue) || parseISO(todayISO())
const day = ref(initial.day)
const month = ref(initial.month)
const year = ref(initial.year)

const currentYear = new Date().getFullYear()
const yearOptions = computed(() => {
  const list = []
  const min = Math.min(currentYear - 10, year.value)
  const max = Math.max(currentYear + 1, year.value)
  for (let y = max; y >= min; y--) list.push(y)
  return list
})
const dayOptions = computed(() => Array.from({ length: daysInMonth(year.value, month.value) }, (_, i) => i + 1))
const preview = computed(() => formatThaiDateLong(toISO(year.value, month.value, day.value)))

function commit() {
  const max = daysInMonth(year.value, month.value)
  if (day.value > max) day.value = max
  emit('update:modelValue', toISO(year.value, month.value, day.value))
}
function setToday() {
  const t = parseISO(todayISO())
  day.value = t.day
  month.value = t.month
  year.value = t.year
}
watch([day, month, year], commit)

watch(() => props.modelValue, (value) => {
  const parts = parseISO(value)
  if (!parts) return
  day.value = parts.day
  month.value = parts.month
  year.value = parts.year
})

if (!parseISO(props.modelValue)) emit('update:modelValue', toISO(year.value, month.value, day.value))
</script>

<template>
  <fieldset class="date-picker">
    <legend>{{ label }}<template v-if="required"> *</template></legend>
    <div class="date-selects">
      <label class="date-part day">
        <span class="sr-only">วัน</span>
        <select v-model.number="day" aria-label="วัน">
          <option v-for="d in dayOptions" :key="d" :value="d">{{ d }}</option>
        </select>
      </label>
      <label class="date-part month">
        <span class="sr-only">เดือน</span>
        <select v-model.number="month" aria-label="เดือน">
          <option v-for="(name, index) in thaiMonths" :key="name" :value="index + 1">{{ name }}</option>
        </select>
      </label>
      <label class="date-part year">
        <span class="sr-only">ปี พ.ศ.</span>
        <select v-model.number="year" aria-label="ปี พ.ศ.">
          <option v-for="y in yearOptions" :key="y" :value="y">{{ y + BE_OFFSET }}</option>
        </select>
      </label>
      <button class="button small today-btn" type="button" @click="setToday">วันนี้</button>
    </div>
    <p class="date-preview"><AppIcon name="calendar" :size="15" /> {{ preview }} <small>(พ.ศ.)</small></p>
  </fieldset>
</template>
