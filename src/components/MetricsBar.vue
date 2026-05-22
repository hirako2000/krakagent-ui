<template>
  <section class="bg-[#060a14] border-b border-slate-800/80 px-6 py-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
    <div>
      <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Paper Account Balance</span>
      <span class="text-lg font-bold font-mono text-emerald-400 mt-1 block">
        ${{ formatNumber(paperBalance) }} <span class="text-xs text-slate-500 font-normal">USD</span>
      </span>
    </div>
    <div>
      <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Live Account Balance</span>
      <span class="text-lg font-bold font-mono text-slate-400 mt-1 block">
        ${{ formatNumber(liveBalance) }} <span class="text-xs text-slate-600 font-normal">USD</span>
      </span>
    </div>
    <div>
      <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Total Net Return (PnL)</span>
      <span :class="['text-lg font-bold font-mono mt-1 block', pnlValue >= 0 ? 'text-emerald-400' : 'text-rose-400']">
        {{ formatPnL(pnlValue) }} ({{ pnlPercent >= 0 ? '+' : '' }}{{ pnlPercent.toFixed(2) }}%)
      </span>
    </div>
    <div>
      <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Max Drawdown Limit</span>
      <span class="text-lg font-bold font-mono text-white mt-1 block">{{ maxDrawdown }}%</span>
    </div>
    <div class="col-span-2 sm:col-span-4 lg:col-span-1">
      <span class="text-slate-400 text-[0.6875rem] block tracking-wide uppercase font-mono">Kraken API Rate Limit</span>
      <div class="flex items-center gap-2 mt-2">
        <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
          <div class="bg-indigo-500 h-full transition-all duration-500" :style="{ width: `${rateLimitPercent}%` }"></div>
        </div>
        <span class="text-xs font-mono text-slate-400">{{ rateLimitCount }}/150</span>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { accountService } from '../services/account.service'
import { krakenCliService } from '../services/krakenCli.service'
import { useRiskManager } from '../composables/useRiskManager'

const { maxDrawdown } = useRiskManager()
const paperBalance = ref(100000.00)
const liveBalance = ref(0)
const pnlValue = ref(1420.50)
const pnlPercent = ref(1.42)
const rateLimitCount = ref(12)
let balanceInterval = null
let rateLimitInterval = null

const formatNumber = (num) => {
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const formatPnL = (num) => {
  const formatted = formatNumber(Math.abs(num))
  return num >= 0 ? `+$${formatted}` : `-$${formatted}`
}

const rateLimitPercent = computed(() => (rateLimitCount.value / 150) * 100)

const loadBalances = async () => {
  const paperBal = await accountService.getBalance('paper')
  const liveBal = await accountService.getBalance('live')
  const pnl = await accountService.getPnL()
  
  paperBalance.value = paperBal.totalValue
  liveBalance.value = liveBal.totalValue
  pnlValue.value = pnl.totalReturn
  pnlPercent.value = pnl.returnPercent
}

const updateRateLimit = () => {
  const status = krakenCliService.getRateLimitStatus()
  rateLimitCount.value = status.remaining
}

onMounted(async () => {
  await loadBalances()
  
  balanceInterval = setInterval(loadBalances, 10000)
  rateLimitInterval = setInterval(updateRateLimit, 4000)
})

onUnmounted(() => {
  if (balanceInterval) clearInterval(balanceInterval)
  if (rateLimitInterval) clearInterval(rateLimitInterval)
})
</script>