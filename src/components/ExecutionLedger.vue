<template>
  <section class="p-6 bg-slate-950 pt-0">
    <div class="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <!-- Tabs -->
      <div class="flex border-b border-slate-800 mb-4">
        <button
          @click="activeTab = 'history'"
          class="px-4 py-2 text-xs font-mono transition-colors cursor-pointer"
          :class="activeTab === 'history' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-slate-300'"
        >
          Trade History
        </button>
        <button
          @click="activeTab = 'orders'"
          class="px-4 py-2 text-xs font-mono transition-colors cursor-pointer"
          :class="activeTab === 'orders' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-slate-300'"
        >
          Open Orders
        </button>
      </div>

      <!-- Trade History Tab -->
      <div v-if="activeTab === 'history'">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xs font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
            <svg class="w-3.5 h-3.5 text-kraken-purple" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"></path>
            </svg>
            Trade History
          </h2>
          <div class="flex items-center gap-2">
            <button 
              @click="refreshHistory" 
              class="text-xs cursor-pointer font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
              :disabled="isRefreshingHistory"
            >
              <svg v-if="!isRefreshingHistory" class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
        <div v-if="isLoadingHistory" class="overflow-x-auto">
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
          
          <div v-if="trades.length > 10" class="flex justify-center mt-4 pt-2 border-t border-slate-800">
            <button 
              @click="showAllHistory = !showAllHistory" 
              class="text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <svg v-if="!showAllHistory" class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
              </svg>
              <svg v-else class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"></path>
              </svg>
              {{ showAllHistory ? 'Show Less' : `Show More (${trades.length - 10} more)` }}
            </button>
          </div>
        </div>
      </div>

      <!-- Open Orders Tab -->
      <div v-if="activeTab === 'orders'">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xs font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
            <svg class="w-3.5 h-3.5 text-kraken-purple" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            Open Orders
          </h2>
          <div class="flex items-center gap-2">
            <button 
              @click="refreshOrders" 
              class="text-xs cursor-pointer font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
              :disabled="isRefreshingOrders"
            >
              <svg v-if="!isRefreshingOrders" class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
        <div v-if="isLoadingOrders" class="overflow-x-auto">
          <div class="max-h-80 overflow-y-auto">
            <table class="w-full text-left text-xs text-slate-300">
              <thead class="bg-slate-950/60 text-slate-500 font-mono text-[10px] uppercase border-b border-slate-800 sticky top-0 z-10">
                <tr>
                  <th class="p-3">Date & Time</th>
                  <th class="p-3">Order ID</th>
                  <th class="p-3">Type</th>
                  <th class="p-3">Order Type</th>
                  <th class="p-3">Asset Pair</th>
                  <th class="p-3">Volume</th>
                  <th class="p-3">Price</th>
                  <th class="p-3">Reserved</th>
                  <th class="p-3 text-right">Status</th>
                  <th class="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/60 font-mono">
                <tr v-for="i in 3" :key="i">
                  <td class="p-3"><div class="h-4 w-32 bg-slate-700/50 rounded animate-pulse"></div></td>
                  <td class="p-3"><div class="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div></td>
                  <td class="p-3"><div class="h-4 w-16 bg-slate-700/50 rounded animate-pulse"></div></td>
                  <td class="p-3"><div class="h-4 w-16 bg-slate-700/50 rounded animate-pulse"></div></td>
                  <td class="p-3"><div class="h-4 w-20 bg-slate-700/50 rounded animate-pulse"></div></td>
                  <td class="p-3"><div class="h-4 w-24 bg-slate-700/50 rounded animate-pulse"></div></td>
                  <td class="p-3"><div class="h-4 w-20 bg-slate-700/50 rounded animate-pulse"></div></td>
                  <td class="p-3"><div class="h-4 w-16 bg-slate-700/50 rounded animate-pulse"></div></td>
                  <td class="p-3 text-right"><div class="h-4 w-16 bg-slate-700/50 rounded animate-pulse ml-auto"></div></td>
                  <td class="p-3 text-right"><div class="h-4 w-12 bg-slate-700/50 rounded animate-pulse ml-auto"></div></td>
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
                  <th class="p-3">Order ID</th>
                  <th class="p-3">Type</th>
                  <th class="p-3">Order Type</th>
                  <th class="p-3">Asset Pair</th>
                  <th class="p-3">Volume</th>
                  <th class="p-3">Price</th>
                  <th class="p-3">Reserved</th>
                  <th class="p-3 text-right">Status</th>
                  <th class="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/60 font-mono">
                <tr v-for="order in displayedOrders" :key="order.id">
                  <td class="p-3 text-slate-500 whitespace-nowrap">{{ order.timestamp }}</td>
                  <td class="p-3 text-indigo-400 text-[0.825em]">{{ order.id }}</td>
                  <td class="p-3"><span class="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded text-[10px]">{{ order.type }}</span></td>
                  <td class="p-3"><span class="bg-cyan-500/10 text-cyan-400 px-1.5 py-0.5 rounded text-[10px]">{{ order.orderType }}</span></td>
                  <td class="p-3 text-white">{{ order.pair }}</td>
                  <td class="p-3">{{ order.volume }}</td>
                  <td class="p-3 text-slate-300">{{ order.price }}</td>
                  <td class="p-3 text-slate-300">{{ order.reserved }}</td>
                  <td class="p-3 text-right text-amber-400">{{ order.status }}</td>
                  <td class="p-3 text-right">
                    <button 
                      @click="cancelOrder(order.id)"
                      class="text-rose-400 hover:text-rose-300 text-xs font-mono transition-colors"
                      :disabled="isCancelling"
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
                <tr v-if="displayedOrders.length === 0">
                  <td colspan="10" class="p-4 text-center text-slate-500 font-mono">No open orders. Place a limit order to see it here!</td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div v-if="orders.length > 10" class="flex justify-center mt-4 pt-2 border-t border-slate-800">
            <button 
              @click="showAllOrders = !showAllOrders" 
              class="text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <svg v-if="!showAllOrders" class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
              </svg>
              <svg v-else class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"></path>
              </svg>
              {{ showAllOrders ? 'Show Less' : `Show More (${orders.length - 10} more)` }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { executionService } from '../services/execution.service'
import { useToast } from '../composables/useToast'

const { show: showToast } = useToast()
const activeTab = ref('history')
const trades = ref([])
const orders = ref([])
const isLoadingHistory = ref(false)
const isLoadingOrders = ref(false)
const isRefreshingHistory = ref(false)
const isRefreshingOrders = ref(false)
const isCancelling = ref(false)
const showAllHistory = ref(false)
const showAllOrders = ref(false)

const displayedTrades = computed(() => {
  if (showAllHistory.value || trades.value.length <= 10) {
    return trades.value
  }
  return trades.value.slice(0, 10)
})

const displayedOrders = computed(() => {
  if (showAllOrders.value || orders.value.length <= 10) {
    return orders.value
  }
  return orders.value.slice(0, 10)
})

const loadHistory = async () => {
  isLoadingHistory.value = true
  try {
    trades.value = await executionService.getTrades()
  } catch (error) {
    console.error('Failed to load trades:', error)
    showToast('Error', 'Failed to load trade history', 'error')
  } finally {
    isLoadingHistory.value = false
  }
}

const loadOrders = async () => {
  isLoadingOrders.value = true
  try {
    orders.value = await executionService.getOpenOrders()
  } catch (error) {
    console.error('Failed to load orders:', error)
    showToast('Error', 'Failed to load open orders', 'error')
  } finally {
    isLoadingOrders.value = false
  }
}

const refreshHistory = async () => {
  if (isRefreshingHistory.value) return
  isRefreshingHistory.value = true
  showAllHistory.value = false
  try {
    trades.value = await executionService.refreshTrades()
    showToast('History Refreshed', `Loaded ${trades.value.length} trades`, 'success')
  } catch (error) {
    console.error('Failed to refresh trades:', error)
    showToast('Error', 'Failed to refresh trade history', 'error')
  } finally {
    isRefreshingHistory.value = false
  }
}

const refreshOrders = async () => {
  if (isRefreshingOrders.value) return
  isRefreshingOrders.value = true
  isLoadingOrders.value = true  // Add this to show skeleton
  showAllOrders.value = false
  try {
    orders.value = await executionService.refreshOpenOrders()
    showToast('Orders Refreshed', `${orders.value.length} open orders`, 'success')
  } catch (error) {
    console.error('Failed to refresh orders:', error)
    showToast('Error', 'Failed to refresh open orders', 'error')
  } finally {
    isLoadingOrders.value = false  // Add this to hide skeleton
    isRefreshingOrders.value = false
  }
}

const cancelOrder = async (orderId) => {
  if (isCancelling.value) return
  isCancelling.value = true
  try {
    await executionService.cancelOrder(orderId)
    showToast('Order Cancelled', `Order ${orderId} has been cancelled`, 'success')
    await refreshOrders()
  } catch (error) {
    console.error('Failed to cancel order:', error)
    showToast('Error', 'Failed to cancel order', 'error')
  } finally {
    isCancelling.value = false
  }
}

watch(activeTab, async (newTab) => {
  if (newTab === 'history') {
    await refreshHistory()
  } else if (newTab === 'orders') {
    await refreshOrders()
  }
})

// Initial load
onMounted(async () => {
  if (activeTab.value === 'history') {
    await loadHistory()
  } else {
    await loadOrders()
  }
})
</script>