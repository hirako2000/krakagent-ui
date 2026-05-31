<template>
  <div>
    <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
      {{ label }}
    </label>
    <div class="space-y-2">
      <div v-for="(asset, idx) in modelValue" :key="idx" class="flex gap-2">
        <select 
          v-model="modelValue[idx]"
          @change="$emit('update:modelValue', modelValue)"
          class="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors cursor-pointer"
        >
          <option value="">Select asset...</option>
          <option v-for="a in availableAssets" :key="a" :value="a">{{ a }}</option>
        </select>
        <button 
          v-if="modelValue.length > minAssets"
          @click="removeAsset(idx)"
          class="cursor-pointer px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition-colors"
          title="Remove asset"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
      <button 
        v-if="modelValue.length < maxAssets"
        @click="addAsset"
        class="cursor-pointer text-xs text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
      >
        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Add Asset
      </button>
    </div>
    <p v-if="description" class="text-[10px] text-slate-500 mt-1.5">{{ description }}</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { tradingService } from '../services/trading.service'

const props = defineProps({
  modelValue: {
    type: Array,
    required: true
  },
  label: {
    type: String,
    default: 'Assets'
  },
  description: {
    type: String,
    default: ''
  },
  minAssets: {
    type: Number,
    default: 1
  },
  maxAssets: {
    type: Number,
    default: 5
  }
})

const emit = defineEmits(['update:modelValue'])

const availableAssets = ref(['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOT', 'LINK', 'MATIC'])

onMounted(async () => {
  const assetsList = await tradingService.getAssets()
  if (assetsList && assetsList.length > 0) {
    availableAssets.value = assetsList
  }
})

const addAsset = () => {
  const newAssets = [...props.modelValue, '']
  emit('update:modelValue', newAssets)
}

const removeAsset = (index) => {
  const newAssets = [...props.modelValue]
  newAssets.splice(index, 1)
  emit('update:modelValue', newAssets)
}
</script>