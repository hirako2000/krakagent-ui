<template>
  <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
    <div>
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xs font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
          <svg class="w-3.5 h-3.5 text-kraken-purple" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
          </svg>
          Real-Time Feed
        </h2>
      </div>
      
      <div v-if="isLoading" class="space-y-3">
        <div v-for="i in 3" :key="i" class="flex justify-between items-center p-2 rounded bg-slate-950/40 border border-slate-800/60">
          <div class="flex items-center space-x-2">
            <div class="w-7 h-7 rounded bg-slate-800/50 animate-pulse"></div>
            <div>
              <div class="w-16 h-4 bg-slate-800/50 rounded animate-pulse"></div>
              <div class="w-12 h-3 bg-slate-800/50 rounded mt-1 animate-pulse"></div>
            </div>
          </div>
          <div class="text-right">
            <div class="w-20 h-4 bg-slate-800/50 rounded animate-pulse"></div>
            <div class="w-12 h-3 bg-slate-800/50 rounded mt-1 animate-pulse"></div>
          </div>
        </div>
      </div>
      
      <div v-else class="space-y-3">
        <div v-for="asset in assets" :key="asset.pair" class="flex justify-between items-center p-2 rounded bg-slate-950/40 border border-slate-800/60 hover:border-slate-700 transition-colors">
          <div class="flex items-center space-x-2">
            <div class="w-7 h-7 flex items-center justify-center font-bold font-mono text-xs">
              <img :src="formatIconSrc(asset.ticker)"/>
            </div>
            <div>
              <div class="text-sm font-semibold text-slate-100">{{ asset.pair }}</div>
              <div class="text-[10px] text-slate-500 font-mono">{{ asset.type }}</div>
            </div>
          </div>
          <div class="text-right">
            <div v-if="asset.price === null || asset.price === 'N/A'" class="flex justify-end">
              <svg class="w-4 h-4 animate-spin text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <div v-else>
              <div class="text-sm font-bold font-mono text-white">${{ asset.price }}</div>
              <div v-if="false" :class="['text-[10px] font-mono font-medium', asset.change >= 0 ? 'text-emerald-400' : 'text-rose-400']">
                {{ asset.change >= 0 ? '+' : '' }}{{ asset.change }}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center text-[11px] text-slate-500">
      <span>WS Streams</span>
      <span class="flex items-center gap-1.5 font-mono" :class="isConnected ? 'text-emerald-400' : 'text-amber-400'">
        <span class="w-1.5 h-1.5 rounded-full" :class="isConnected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'"></span>
        {{ isConnected ? 'Live Price' : 'Connecting...' }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { marketDataService } from '../services/marketData.service'

// Only show BTC, ETH, SOL
const WATCHLIST_ASSETS = [
  { ticker: 'btc', pair: 'BTCUSD', symbol: '₿', type: 'Crypto Asset',  iconBg: 'bg-amber-500/10 text-amber-500 border border-amber-500/25' },
  { ticker: 'eth', pair: 'ETHUSD', symbol: 'Ξ', type: 'Crypto Asset', iconBg: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/25' },
  { ticker: 'sol', pair: 'SOLUSD', symbol: '◎', type: 'Crypto Asset', iconBg: 'bg-purple-500/10 text-purple-400 border border-purple-500/25' }
]

const assets = ref([])
const isLoading = ref(true)
let unsubscribePrices = null

const isConnected = computed(() => {
  return assets.value && assets.value.length > 0 && assets.value[0].price 
})

const formatIconSrc = (symbol) => {
  return `/assets/img/cryptoicons/${symbol}.png`
}

const formatPrice = (price) => {
  if (price === undefined || price === null) return null
  return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const updateAssetPrice = (pair, tickerData) => {
  const asset = assets.value.find(a => a.pair === pair)
  if (asset && tickerData && tickerData.last !== undefined && tickerData.last !== null) {
    asset.price = formatPrice(tickerData.last)
    asset.change = tickerData.change24h?.toFixed(2) || '0.00'
  }
}

const initializeAssets = async () => {
  isLoading.value = true
  const initialAssets = []
  
  for (const assetConfig of WATCHLIST_ASSETS) {
    try {
      const ticker = await marketDataService.getTicker(assetConfig.pair)
      initialAssets.push({
        ...assetConfig,
        price: ticker.last !== null ? formatPrice(ticker.last) : null,
        change: ticker.change24h !== null ? ticker.change24h.toFixed(2) : null
      })
    } catch (error) {
      console.error(`Failed to load ${assetConfig.pair}:`, error)
      initialAssets.push({
        ...assetConfig,
        price: null,
        change: null
      })
    }
  }
  assets.value = initialAssets
  isLoading.value = false
}

onMounted(async () => {
  await marketDataService.init()
  await initializeAssets()
  
  unsubscribePrices = marketDataService.subscribeToPrices((pair, tickerData) => {
    updateAssetPrice(pair, tickerData)
  })
})

onUnmounted(() => {
  if (unsubscribePrices) unsubscribePrices()
})
</script>