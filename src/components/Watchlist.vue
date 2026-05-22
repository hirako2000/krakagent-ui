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
        <span class="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded font-mono uppercase">Crypto Price</span>
      </div>
      
      <div class="space-y-3">
        <div v-for="asset in assets" :key="asset.pair" class="flex justify-between items-center p-2 rounded bg-slate-950/40 border border-slate-800/60 hover:border-slate-700 transition-colors">
          <div class="flex items-center space-x-2">
            <div :class="['w-7 h-7 rounded flex items-center justify-center font-bold font-mono text-xs', asset.iconBg]">
              {{ asset.symbol }}
            </div>
            <div>
              <div class="text-sm font-semibold text-slate-100">{{ asset.pair }}</div>
              <div class="text-[10px] text-slate-500 font-mono">{{ asset.type }}</div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-sm font-bold font-mono text-white">${{ asset.price }}</div>
            <div :class="['text-[10px] font-mono font-medium', asset.change >= 0 ? 'text-emerald-400' : 'text-rose-400']">
              {{ asset.change >= 0 ? '+' : '' }}{{ asset.change }}%
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center text-[11px] text-slate-500">
      <span>WS Streams Connected</span>
      <span class="flex items-center gap-1.5 font-mono text-cyan-400">
        <span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
        {{ isConnected ? 'Live' : 'Connecting...' }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { marketDataService, SUPPORTED_ASSETS } from '../services/marketData.service'

const assets = ref([])
let unsubscribePrices = null

const isConnected = computed(() => marketDataService.isConnected())

const formatPrice = (price) => {
  if (price === undefined || price === null) return 'N/A'
  return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const updateAssetPrice = (pair, tickerData) => {
  const asset = assets.value.find(a => a.pair === pair)
  if (asset && tickerData && tickerData.last !== undefined && tickerData.last !== null) {
    asset.price = formatPrice(tickerData.last)
    asset.change = tickerData.change24h?.toFixed(2) || '0.00'
  } else if (asset) {
    asset.price = 'N/A'
    asset.change = 'N/A'
  }
}

const initializeAssets = async () => {
  const initialAssets = []
  for (const assetConfig of SUPPORTED_ASSETS) {
    try {
      const ticker = await marketDataService.getTicker(assetConfig.pair)
      initialAssets.push({
        ...assetConfig,
        price: ticker.last !== null ? formatPrice(ticker.last) : 'N/A',
        change: ticker.change24h !== null ? ticker.change24h.toFixed(2) : 'N/A'
      })
    } catch (error) {
      console.error(`Failed to load ${assetConfig.pair}:`, error)
      initialAssets.push({
        ...assetConfig,
        price: 'N/A',
        change: 'N/A'
      })
    }
  }
  assets.value = initialAssets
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