<template>
  <section class="bg-[#060a14] border-b border-slate-800/80 px-6 py-4">
    <!-- Skeleton Loading State -->
    <div v-if="isLoading" class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
      <div v-for="i in 5" :key="i">
        <div class="w-24 h-3 bg-slate-800/50 rounded animate-pulse mb-2"></div>
        <div class="w-32 h-6 bg-slate-800/50 rounded animate-pulse"></div>
      </div>
    </div>
    
    <!-- Metrics Grid -->
    <div v-else class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
      <!-- Current Portfolio Value -->
      <div>
        <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Portfolio Value</span>
        <div class="mt-1">
          <span class="text-lg font-bold font-mono text-emerald-400">
            ${{ formatNumber(currentValue) }} <span class="text-xs text-slate-500 font-normal">USD</span>
          </span>
        </div>
      </div>
      
      <!-- Total Net Return (PnL) -->
      <div>
        <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Total Net Return (PnL)</span>
        <div class="mt-1">
          <span :class="['text-lg font-bold font-mono', pnlValue >= 0 ? 'text-emerald-400' : 'text-rose-400']">
            {{ formatPnL(pnlValue) }} ({{ pnlPercent >= 0 ? '+' : '' }}{{ pnlPercent.toFixed(2) }}%)
          </span>
        </div>
      </div>
      
      <!-- Total Trades -->
      <div>
        <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Total Trades</span>
        <div class="mt-1">
          <span class="text-lg font-bold font-mono text-white">{{ totalTrades }}</span>
        </div>
      </div>
      
      <!-- Open Orders -->
      <div>
        <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Open Orders</span>
        <div class="mt-1">
          <span class="text-lg font-bold font-mono text-white">{{ openOrders }}</span>
        </div>
      </div>
      
      <!-- Max Drawdown Limit (placeholder for now) -->
      <div>
        <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Max Drawdown Limit</span>
        <div class="mt-1">
          <span class="text-lg font-bold font-mono text-white">{{ maxDrawdown }}%</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { accountService } from '../services/account.service'
import { useRiskManager } from '../composables/useRiskManager'

const { maxDrawdown } = useRiskManager()
const currentValue = ref(0)
const pnlValue = ref(0)
const pnlPercent = ref(0)
const totalTrades = ref(0)
const openOrders = ref(0)
const isLoading = ref(true)

const formatNumber = (num) => {
  if (num === undefined || num === null) return '0.00'
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const formatPnL = (num) => {
  const formatted = formatNumber(Math.abs(num))
  return num >= 0 ? `+$${formatted}` : `-$${formatted}`
}

const loadMetrics = async () => {
  isLoading.value = true
  try {
    const status = await accountService.getPaperStatus()
    currentValue.value = status.currentValue
    pnlValue.value = status.unrealizedPnL
    pnlPercent.value = status.unrealizedPnLPct
    totalTrades.value = status.totalTrades
    openOrders.value = status.openOrders
  } catch (error) {
    console.error('[MetricsBar] Failed to load metrics:', error)
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  await loadMetrics()
})
</script>