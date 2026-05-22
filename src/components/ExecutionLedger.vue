<template>
  <section class="p-6 bg-slate-950 pt-0">
    <div class="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xs font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
          <svg class="w-3.5 h-3.5 text-kraken-purple" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"></path>
          </svg>
          Simulation &amp; Execution Ledger
        </h2>
        <div class="flex items-center gap-2">
          <button @click="clearLedger" class="text-xs cursor-pointer font-mono text-slate-500 hover:text-slate-300">[Reset History]</button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-slate-300">
          <thead class="bg-slate-950/60 text-slate-500 font-mono text-[10px] uppercase border-b border-slate-800">
            <tr>
              <th class="p-3">Timestamp</th>
              <th class="p-3">Ref ID</th>
              <th class="p-3">Type</th>
              <th class="p-3">Asset Pair</th>
              <th class="p-3">Volume</th>
              <th class="p-3">Target / Exec Price</th>
              <th class="p-3">Mode</th>
              <th class="p-3 text-right">Action status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 font-mono">
            <tr v-for="trade in trades" :key="trade.id">
              <td class="p-3 text-slate-500">{{ trade.timestamp }}</td>
              <td class="p-3 text-indigo-400 text-[0.825em]">{{ trade.id }}</td>
              <td class="p-3"><span class="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded text-[10px]">{{ trade.type }}</span></td>
              <td class="p-3 text-white">{{ trade.pair }}</td>
              <td class="p-3">{{ trade.volume }}</td>
              <td class="p-3 text-slate-300">{{ trade.price }}</td>
              <td class="p-3 text-emerald-400">{{ trade.mode }}</td>
              <td class="p-3 text-right text-emerald-400">{{ trade.status }}</td>
            </tr>
            <tr v-if="trades.length === 0">
              <td colspan="8" class="p-4 text-center text-slate-500 font-mono">No actions executed in this session.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { executionService } from '../services/execution.service'
import { useToast } from '../composables/useToast'

const { show: showToast } = useToast()
const trades = ref([])

const loadTrades = async () => {
  trades.value = await executionService.getTrades()
}

const clearLedger = async () => {
  await executionService.clearTrades()
  trades.value = []
  showToast('Ledger cleared', 'Performance tracking state reset successfully.', 'info')
}

const handleNewTrade = (event) => {
  trades.value.unshift(event.detail)
}

const handleTradesCleared = () => {
  trades.value = []
}

onMounted(async () => {
  await loadTrades()
  window.addEventListener('execution-trade-added', handleNewTrade)
  window.addEventListener('execution-trades-cleared', handleTradesCleared)
})

onUnmounted(() => {
  window.removeEventListener('execution-trade-added', handleNewTrade)
  window.removeEventListener('execution-trades-cleared', handleTradesCleared)
})
</script>