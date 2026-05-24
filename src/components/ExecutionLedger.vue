<template>
  <section class="p-6 bg-slate-950 pt-0">
    <div class="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xs font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
          <svg class="w-3.5 h-3.5 text-kraken-purple" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"></path>
          </svg>
          Execution Ledger
        </h2>
        <div class="flex items-center gap-2">
          <button 
            @click="refreshLedger" 
            class="text-xs cursor-pointer font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            :disabled="isRefreshing"
          >
            <svg v-if="!isRefreshing" class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
            </svg>
            <svg v-else class="w-3 h-3 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Refresh
          </button>
        </div>
      </div>

      <!-- Skeleton Loading State -->
      <div v-if="isLoading" class="overflow-x-auto">
        <div class="max-h-80 overflow-y-auto">
          <table class="w-full text-left text-xs text-slate-300">
            <thead class="bg-slate-950/60 text-slate-500 font-mono text-[10px] uppercase border-b border-slate-800 sticky top-0 z-10">
              <tr>
                <th class="p-3">Date & Time</th>
                <th class="p-3">Ref ID</th>
                <th class="p-3">Type</th>
                <th class="p-3">Asset Pair</th>
                <th class="p-3">Volume</th>
                <th class="p-3">Exec Price</th>
                <th class="p-3">Mode</th>
                <th class="p-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/60 font-mono">
              <tr v-for="i in 5" :key="i">
                <td class="p-3"><div class="h-4 w-32 bg-slate-700/50 rounded animate-pulse"></div></td>
                <td class="p-3"><div class="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div></td>
                <td class="p-3"><div class="h-4 w-16 bg-slate-700/50 rounded animate-pulse"></div></td>
                <td class="p-3"><div class="h-4 w-20 bg-slate-700/50 rounded animate-pulse"></div></td>
                <td class="p-3"><div class="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div></td>
                <td class="p-3"><div class="h-4 w-28 bg-slate-700/50 rounded animate-pulse"></div></td>
                <td class="p-3"><div class="h-4 w-16 bg-slate-700/50 rounded animate-pulse"></div></td>
                <td class="p-3 text-right"><div class="h-4 w-20 bg-slate-700/50 rounded animate-pulse ml-auto"></div></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Actual Data -->
      <div v-else class="overflow-x-auto">
        <div class="max-h-80 overflow-y-auto">
          <table class="w-full text-left text-xs text-slate-300">
            <thead class="bg-slate-950/60 text-slate-500 font-mono text-[10px] uppercase border-b border-slate-800 sticky top-0 z-10">
              <tr>
                <th class="p-3">Date & Time</th>
                <th class="p-3">Ref ID</th>
                <th class="p-3">Type</th>
                <th class="p-3">Asset Pair</th>
                <th class="p-3">Volume</th>
                <th class="p-3">Exec Price</th>
                <th class="p-3">Mode</th>
                <th class="p-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/60 font-mono">
              <tr v-for="trade in displayedTrades" :key="trade.id">
                <td class="p-3 text-slate-500 whitespace-nowrap">{{ trade.timestamp }}</td>
                <td class="p-3 text-indigo-400 text-[0.825em]">{{ trade.id }}</td>
                <td class="p-3"><span class="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded text-[10px]">{{ trade.type }}</span></td>
                <td class="p-3 text-white">{{ trade.pair }}</td>
                <td class="p-3">{{ trade.volume }}</td>
                <td class="p-3 text-slate-300">{{ trade.price }}</td>
                <td class="p-3 text-emerald-400">{{ trade.mode }}</td>
                <td class="p-3 text-right text-emerald-400">{{ trade.status }}</td>
              </tr>
              <tr v-if="displayedTrades.length === 0">
                <td colspan="8" class="p-4 text-center text-slate-500 font-mono">No trades found. Start trading to see your history!</td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <!-- Show More / Show Less Button -->
        <div v-if="trades.length > 10" class="flex justify-center mt-4 pt-2 border-t border-slate-800">
          <button 
            @click="showAll = !showAll" 
            class="text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <svg v-if="!showAll" class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
            </svg>
            <svg v-else class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"></path>
            </svg>
            {{ showAll ? 'Show Less' : `Show More (${trades.length - 10} more)` }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { executionService } from '../services/execution.service'
import { useToast } from '../composables/useToast'

const { show: showToast } = useToast()
const trades = ref([])
const isLoading = ref(false)
const isRefreshing = ref(false)
const showAll = ref(false)

const displayedTrades = computed(() => {
  if (showAll.value || trades.value.length <= 10) {
    return trades.value
  }
  return trades.value.slice(0, 10)
})

const loadTrades = async () => {
  isLoading.value = true
  try {
    trades.value = await executionService.getTrades()
  } catch (error) {
    console.error('Failed to load trades:', error)
    showToast('Error', 'Failed to load trade history', 'error')
  } finally {
    isLoading.value = false
  }
}

const refreshLedger = async () => {
  if (isRefreshing.value) return
  isRefreshing.value = true
  showAll.value = false
  try {
    trades.value = await executionService.refreshTrades()
    showToast('Ledger Refreshed', `Loaded ${trades.value.length} trades`, 'success')
  } catch (error) {
    console.error('Failed to refresh trades:', error)
    showToast('Error', 'Failed to refresh trade history', 'error')
  } finally {
    isRefreshing.value = false
  }
}

onMounted(async () => {
  await loadTrades()
})
</script>