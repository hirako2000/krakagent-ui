<template>
  <div>
    <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
      Schedule
    </label>
    <select 
      v-model="selectedSchedule"
      @change="$emit('update:modelValue', selectedSchedule)"
      class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors cursor-pointer"
    >
      <option value="every_1_minute">Every minute</option>
      <option value="every_5_minutes">Every 5 minutes</option>
      <option value="every_10_minutes">Every 10 minutes</option>
      <option value="every_30_minutes">Every 30 minutes</option>
      <option value="every_hour">Every hour</option>
      <option value="every_day">Every day</option>
      <option value="every_week">Every week</option>
    </select>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: 'every_15_minutes'
  }
})

const emit = defineEmits(['update:modelValue'])

const selectedSchedule = ref(props.modelValue)

watch(() => props.modelValue, (newVal) => {
  selectedSchedule.value = newVal
})
</script>