<template>
  <div v-if="isOpen" class="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50" @click.self="$emit('close')">
    <div class="bg-slate-800 rounded-lg border border-slate-700 max-w-lg w-full mx-4">
      <div class="p-6 border-b border-slate-700">
        <h3 class="text-xl font-semibold text-white">Create New Strategy</h3>
      </div>
      <div class="p-6">
        <label class="block text-sm text-slate-300 mb-2">Strategy Name</label>
        <input 
          type="text" 
          v-model="form.name"
          class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm mb-4" 
          placeholder="e.g., BTC RSI Mean Reversion">
        
        <label class="block text-sm text-slate-300 mb-2">Description (Natural Language)</label>
        <textarea 
          v-model="form.description"
          rows="3" 
          class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm mb-4" 
          placeholder="e.g., Buy BTC when RSI drops below 30, sell when RSI goes above 70"></textarea>
        
        <label class="block text-sm text-slate-300 mb-2">Strategy Type</label>
        <select v-model="form.type" class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm mb-4">
          <option value="RSI">RSI Mean Reversion</option>
          <option value="Grid">Grid Trading</option>
          <option value="Arbitrage">Triangular Arbitrage</option>
          <option value="Trailing">Trailing Stop + Take Profit</option>
        </select>
        
        <div class="flex gap-3">
          <button @click="createStrategy" class="flex-1 px-4 py-2 cursor-pointer bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg text-white text-sm font-medium hover:shadow-lg transition-all">
            Create Strategy
          </button>
          <button @click="$emit('close')" class="flex-1 px-4 py-2 cursor-pointer bg-slate-700 rounded-lg text-white text-sm font-medium hover:bg-slate-600 transition-colors">
            Cancel
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  isOpen: Boolean
})

const emit = defineEmits(['close', 'create'])

const form = ref({
  name: '',
  description: '',
  type: 'RSI'
})

const createStrategy = () => {
  if (form.value.name && form.value.description) {
    emit('create', { ...form.value })
    form.value = { name: '', description: '', type: 'RSI' }
  }
}

// Reset form when modal closes
watch(() => props.isOpen, (newVal) => {
  if (!newVal) {
    form.value = { name: '', description: '', type: 'RSI' }
  }
})
</script>