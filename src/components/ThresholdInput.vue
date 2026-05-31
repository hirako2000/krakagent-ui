<template>
  <div>
    <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
      {{ label }}
    </label>
    <div class="relative">
      <input 
        type="number"
        :value="modelValue"
        @input="$emit('update:modelValue', parseFloat($event.target.value) || 0)"
        class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
        :step="step"
        :min="min"
        :max="max"
      >
      <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">{{ unit }}</span>
    </div>
    <p v-if="description" class="text-[10px] text-slate-500 mt-1.5">{{ description }}</p>
  </div>
</template>

<script setup>
defineProps({
  modelValue: {
    type: Number,
    required: true
  },
  label: {
    type: String,
    default: 'Threshold'
  },
  description: {
    type: String,
    default: ''
  },
  step: {
    type: Number,
    default: 1
  },
  min: {
    type: Number,
    default: 1
  },
  max: {
    type: Number,
    default: 100
  },
  unit: {
    type: String,
    default: 'USD'
  }
})

const emit = defineEmits(['update:modelValue'])
</script>