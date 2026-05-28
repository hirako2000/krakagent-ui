<template>
  <div class="space-y-6 p-6">
    <!-- Asset Allocation  -->
    <div class="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xs font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
          <svg class="w-3.5 h-3.5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
          </svg>
          Current Holdings
        </h2>
      </div>

      <!-- Skeleton loading for holdings -->
      <div v-if="isLoadingHoldings" class="space-y-3">
        <div v-for="i in 3" :key="i" class="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
          <div class="flex items-center gap-3 flex-1">
            <div class="w-8 h-8 bg-slate-700/50 rounded-full animate-pulse"></div>
            <div class="flex-1">
              <div class="h-4 w-20 bg-slate-700/50 rounded animate-pulse mb-1"></div>
              <div class="h-3 w-24 bg-slate-700/50 rounded animate-pulse"></div>
            </div>
          </div>
          <div class="text-right">
            <div class="h-4 w-24 bg-slate-700/50 rounded animate-pulse mb-1"></div>
            <div class="h-3 w-16 bg-slate-700/50 rounded animate-pulse ml-auto"></div>
          </div>
        </div>
      </div>

      <!-- Holdings list with price loading spinners -->
      <div v-else-if="holdings.length > 0" class="space-y-2">
        <div 
          v-for="holding in holdings" 
          :key="holding.asset"
          class="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg hover:bg-slate-800/50 transition-colors"
        >
          <div class="flex items-center gap-3 flex-1">
            <div class="w-7 h-7 flex items-center justify-center font-bold font-mono text-xs">
              <img :src="formatIconSrc(holding.asset)"/>
            </div>
            <div>
              <div class="text-sm font-medium text-white">{{ holding.asset }}</div>
              <div class="text-xs text-slate-500">{{ holding.amount.toFixed(4) }} units</div>
            </div>
          </div>
          <div class="text-right">
            <!-- Show spinner while loading price -->
            <div v-if="holding.loadingPrice" class="flex justify-end">
              <svg class="w-4 h-4 animate-spin text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <div v-else>
              <div class="text-sm font-semibold text-white">${{ formatNumber(holding.valueUsd) }}</div>
              <div class="text-xs text-slate-500">@ ${{ formatNumber(holding.price) }}</div>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="!isLoadingHoldings && holdings.length === 0" class="text-center text-slate-400 text-sm py-8">
        <p>No holdings found.</p>
        <p class="text-xs mt-2">Start trading to see your portfolio!</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { accountService } from '../services/account.service'
import { marketDataService } from '../services/marketData.service'

// State
const holdings = ref([])

// Loading states
const isLoading = ref(true)
const isLoadingHoldings = ref(true)

let pnlChart = null
let unsubscribePrices = null
let balanceUpdateHandler = null
let portfolioUpdateHandler = null


// Formatting helpers
const formatNumber = (num) => {
  if (num === undefined || num === null) return '0.00'
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const formatIconSrc = (symbol) => {
    const ticker = symbol.toLowerCase();
  return `/assets/img/cryptoicons/${ticker}.png`
}


// Load holdings with current prices
const loadHoldings = async () => {
  isLoadingHoldings.value = true
  try {
    const balanceData = await accountService.getRawBalance('paper')
    const assets = []
    
    for (const [asset, data] of Object.entries(balanceData)) {
      const amount = data.total || data
      if (amount <= 0) continue
      
      if (asset === 'USD') {
        assets.push({
          asset: 'USD',
          amount: amount,
          price: 1,
          valueUsd: amount,
          loadingPrice: false,
          pair: null
        })
      } else {
        const pair = `${asset}USD`
        assets.push({
          asset: asset,
          amount: amount,
          price: 0,
          valueUsd: 0,
          loadingPrice: true,
          pair: pair
        })
        
        // Fetch price asynchronously
        marketDataService.getTicker(pair).then(ticker => {
          const price = ticker.last || 0
          const assetIndex = assets.findIndex(a => a.asset === asset)
          if (assetIndex !== -1) {
            assets[assetIndex].price = price
            assets[assetIndex].valueUsd = amount * price
            assets[assetIndex].loadingPrice = !price
            // Force reactivity
            holdings.value = [...assets]
          }
        }).catch(error => {
          console.error(`[Portfolio] Failed to get price for ${asset}:`, error)
          const assetIndex = assets.findIndex(a => a.asset === asset)
          if (assetIndex !== -1) {
            assets[assetIndex].loadingPrice = false
            holdings.value = [...assets]
          }
        })
      }
    }
    
    // Sort by value descending (USD first since it has value immediately)
    assets.sort((a, b) => b.valueUsd - a.valueUsd)
    holdings.value = assets
    
  } catch (error) {
    console.error('[Portfolio] Failed to load holdings:', error)
    holdings.value = []
  } finally {
    isLoadingHoldings.value = false
  }
}

// Update holding price when ticker updates
const updateHoldingPrice = (pair, tickerData) => {
  const asset = holdings.value.find(h => h.pair === pair)
  if (asset && tickerData && tickerData.last !== undefined && tickerData.last !== null && tickerData.last > 0) {
    asset.price = tickerData.last
    asset.valueUsd = asset.amount * tickerData.last
    asset.loadingPrice = false
    // Force reactivity
    holdings.value = [...holdings.value]
  }
}


onMounted(async () => {
  isLoading.value = true
  try {
    await marketDataService.init()
    await loadHoldings()
    
    // Subscribe to price updates for holdings
    unsubscribePrices = marketDataService.subscribeToPrices((pair, tickerData) => {
      updateHoldingPrice(pair, tickerData)
    })

    
  } catch (error) {
    console.error('[Portfolio] Failed to initialize:', error)
  } finally {
    isLoading.value = false
  }
})

onUnmounted(() => {
  if (unsubscribePrices) unsubscribePrices()


})
</script>

<style scoped>
canvas {
  max-height: 300px;
  width: 100%;
}
</style>