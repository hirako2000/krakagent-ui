<template>
  <section class="bg-[#060a14] border-b border-slate-800/80 px-6 py-4">
    <!-- Skeleton Loading State -->
    <div v-if="isLoading" class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
      <div v-for="i in 3" :key="i">
        <div class="w-24 h-4 bg-slate-800/50 rounded animate-pulse mb-2"></div>
        <div class="w-32 h-6 bg-slate-800/50 rounded animate-pulse"></div>
      </div>
    </div>
    
    <!-- Metrics Grid -->
    <div v-else class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-8">
      <!-- USD Balance -->
      <div>
        <span class="text-slate-400 text-sm block tracking-wide uppercase font-mono">USD Balance</span>
        <div class="mt-1">
          <span class="text-lg font-bold font-mono text-white">
            ${{ formatNumber(usdBalance) }} <span class="text-xs text-slate-500 font-normal">USD</span>
          </span>
        </div>
      </div>
      
      <!-- Portfolio Value -->
      <div>
        <span class="text-slate-400 text-xs block tracking-wide uppercase font-mono text-right">Portfolio Value</span>
        <div class="mt-1 text-right">
          <span class="text-lg font-bold font-mono text-emerald-400">
            ${{ formatNumber(currentValue) }} <span class="text-xs text-slate-500 font-normal">USD</span>
          </span>
        </div>
      </div>
      
      <!-- Total Net Return (PnL) -->
      <div>
        <span class="text-slate-400 text-xs block tracking-wide uppercase font-mono">Total Net Return (PnL)</span>
        <div class="mt-1">
          <span :class="['text-lg font-bold font-mono', pnlValue >= 0 ? 'text-emerald-400' : 'text-rose-400']">
            {{ formatPnL(pnlValue) }} ({{ pnlPercent >= 0 ? '+' : '' }}{{ pnlPercent.toFixed(2) }}%)
          </span>
        </div>
      </div>
      
      <!-- Total Trades -->
      <div>
        <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono text-right">Trades</span>
        <div class="mt-1 text-right">
          <span class="text-lg font-bold font-mono text-white">{{ totalTrades }}</span>
        </div>
      </div>
      
      <!-- Open Orders -->
      <div class="hidden lg:block ">
        <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono text-right">Open Orders</span>
        <div class="mt-1 text-right">
          <span class="text-lg font-bold font-mono text-white">{{ openOrders }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { accountService } from '../services/account.service'
import { websocketService } from '../services/websocket.service'
import { useRiskManager } from '../composables/useRiskManager'

const { maxDrawdown } = useRiskManager()
const usdBalance = ref(0)
const currentValue = ref(0)
const pnlValue = ref(0)
const pnlPercent = ref(0)
const totalTrades = ref(0)
const openOrders = ref(0)
const isLoading = ref(true)

let balanceUpdateHandler = null
let portfolioUpdateHandler = null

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
    // Get paper status for portfolio metrics
    const status = await accountService.getPaperStatus()
    currentValue.value = status.currentValue
    pnlValue.value = status.unrealizedPnL
    pnlPercent.value = status.unrealizedPnLPct
    totalTrades.value = status.totalTrades
    openOrders.value = status.openOrders
    
    // Get raw balance for USD balance
    const balance = await accountService.getRawBalance('paper')
    usdBalance.value = balance.USD || 0
    
  } catch (error) {
    console.error('[MetricsBar] Failed to load metrics:', error)
  } finally {
    isLoading.value = false
  }
}

const refreshMetrics = async () => {
  try {
    const status = await accountService.getPaperStatus()
    currentValue.value = status.currentValue
    pnlValue.value = status.unrealizedPnL
    pnlPercent.value = status.unrealizedPnLPct
    totalTrades.value = status.totalTrades
    openOrders.value = status.openOrders
    
    const balance = await accountService.getRawBalance('paper')
    usdBalance.value = balance.USD || 0
  } catch (error) {
    console.error('[MetricsBar] Failed to refresh metrics:', error)
  }
}

onMounted(async () => {
  await loadMetrics()
  
  // Listen for balance updates
  balanceUpdateHandler = () => refreshMetrics()
  window.addEventListener('balance-updated', balanceUpdateHandler)
  
  // Listen for portfolio updates (when ticker changes)
  portfolioUpdateHandler = () => refreshMetrics()
  window.addEventListener('portfolio-updated', portfolioUpdateHandler)
})

onUnmounted(() => {
  if (balanceUpdateHandler) {
    window.removeEventListener('balance-updated', balanceUpdateHandler)
  }
  if (portfolioUpdateHandler) {
    window.removeEventListener('portfolio-updated', portfolioUpdateHandler)
  }
})
</script>