<template>
  <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-full">
    <div>
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xs font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
          <svg class="w-3.5 h-3.5 text-kraken-purple" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
          </svg>
          Real-Time Feed
        </h2>
        <button 
          @click="openEditModal" 
          class="text-xs cursor-pointer text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
        >
          <div class="w-3 h-3" v-html="editSvg"></div>
          Edit
        </button>
      </div>
      
      <div class="max-h-96 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
        <div v-for="asset in displayAssets" :key="asset.pair" class="flex justify-between items-center p-2 rounded bg-slate-950/40 border border-slate-800/60 hover:border-slate-700 transition-colors">
          <div class="flex items-center space-x-2">
            <div class="w-7 h-7 flex items-center justify-center font-bold font-mono text-xs">
              <img :src="formatIconSrc(asset.ticker)" @error="handleImageError" />
            </div>
            <div>
              <div class="text-sm font-semibold text-slate-100">{{ asset.pair }}</div>
              <div class="text-[10px] text-slate-500 font-mono">{{ asset.type }}</div>
            </div>
          </div>
          <div class="text-right">
            <!-- Show spinner while loading -->
            <div v-if="asset.loading" class="flex justify-end">
              <div class="w-4 h-4 animate-spin text-cyan-400" v-html="spinnerSvg"></div>
            </div>
            <!-- Show price when loaded -->
            <div v-else-if="asset.price && asset.price !== 'N/A' && asset.price !== 0">
              <div class="text-sm font-bold font-mono text-white">${{ asset.price }}</div>
            </div>
            <!-- Show placeholder when no price available -->
            <div v-else class="text-slate-500 text-xs">
              --
            </div>
          </div>
        </div>
        
        <!-- Empty state -->
        <div v-if="displayAssets.length === 0" class="text-center text-slate-500 py-8">
          <p class="text-sm">No assets in watchlist</p>
          <p class="text-xs mt-2">Click Edit to add assets</p>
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

    <!-- Edit Watchlist Modal (same as before) -->
    <div v-if="editModalOpen" class="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50" @click.self="closeEditModal">
      <div class="bg-slate-800 rounded-xl border border-slate-700 max-w-lg w-full mx-4">
        <div class="p-5 border-b border-slate-700">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-white">Edit Watchlist</h3>
            <button @click="closeEditModal" class="text-slate-400 cursor-pointer hover:text-slate-300 transition-colors">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div class="p-5 space-y-4">
          <!-- Add Asset Section -->
          <div>
            <div class="flex gap-2">
              <select 
                v-model="selectedAssetToAdd"
                class="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                <option value="">Select asset...</option>
                <option v-for="asset in availableAssets" :key="asset" :value="asset">{{ asset }}</option>
              </select>
              <button 
                @click="addAsset"
                :disabled="!selectedAssetToAdd || isAssetInWatchlist(selectedAssetToAdd)"
                class="px-4 py-2 cursor-pointer bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add
              </button>
            </div>
            <p v-if="selectedAssetToAdd && isAssetInWatchlist(selectedAssetToAdd)" class="text-[10px] text-amber-400 mt-1">
              Asset already in watchlist
            </p>
          </div>

          <!-- Current Watchlist -->
          <div>
            <label class="block text-xs font-mono text-slate-400 mb-2 uppercase tracking-wider">Current Watchlist ({{ watchlistAssets.length }})</label>
            <div class="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
              <div 
                v-for="asset in watchlistAssets" 
                :key="asset.ticker"
                class="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg border border-slate-700"
              >
                <div class="flex items-center gap-3">
                  <div class="w-7 h-7 flex items-center justify-center">
                    <img :src="formatIconSrc(asset.ticker)" class="w-6 h-6" @error="handleImageError" />
                  </div>
                  <div>
                    <div class="text-sm font-medium text-white">{{ asset.pair }}</div>
                    <div class="text-[10px] text-slate-500 font-mono">{{ asset.type }}</div>
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <span v-if="!canRemove(asset)" class="text-[10px] text-slate-500">(Protected)</span>
                  <button 
                    v-if="canRemove(asset)"
                    @click="removeAsset(asset.ticker)"
                    class="p-1.5 cursor-pointer bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                  >
                    <div class="w-4 h-4 text-red-400" v-html="trashSvg"></div>
                   
                  </button>
                </div>
              </div>
              <div v-if="watchlistAssets.length === 0" class="text-center text-slate-500 py-4">
                No assets in watchlist
              </div>
            </div>
          </div>
        </div>

        <div class="p-5 border-t border-slate-700 flex gap-3">
          <button 
            @click="saveWatchlist"
            class="flex-1 px-4 py-2 cursor-pointer bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Save Changes
          </button>
          <button 
            @click="resetToDefault"
            class="flex-1 px-4 py-2 cursor-pointer bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Reset to Default
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: #1e293b;
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #475569;
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #5b6e8c;
}
</style>
<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { marketDataService } from '../services/marketData.service'
import { accountService } from '../services/account.service'
import { tradingService } from '../services/trading.service'
import { editSvg, spinnerSvg, trashSvg } from '@/assets/icons'

const WATCHLIST_STORAGE_KEY = 'kraken_watchlist'
const PROTECTED_ASSETS = ['BTC']

const watchlistAssets = ref([])
const editModalOpen = ref(false)
const selectedAssetToAdd = ref('')
const availableAssets = ref([])
let priceUpdateUnsubscribe = null

const isConnected = computed(() => {
  return watchlistAssets.value.length > 0 && watchlistAssets.value.some(a => a.price)
})

const displayAssets = computed(() => watchlistAssets.value)

const assetTypeMap = {
  'BTC': 'Crypto Asset',
  'ETH': 'Crypto Asset',
  'SOL': 'Crypto Asset',
  'default': 'Crypto Asset'
}

const formatIconSrc = (symbol) => {
  return `/assets/img/cryptoicons/${symbol.toLowerCase()}.png`
}

const handleImageError = (event) => {
  event.target.src = '/assets/img/cryptoicons/generic.png'
}

const formatPrice = (price) => {
  if (price === undefined || price === null) return null
  return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const updateAssetPrice = (pair, tickerData) => {
  const asset = watchlistAssets.value.find(a => a.pair === pair)
  if (asset && tickerData && tickerData.last !== undefined && tickerData.last !== null) {
    asset.price = formatPrice(tickerData.last)
    asset.loading = false
  }
}

// Subscribe to all watchlist assets
const subscribeToWatchlistPrices = async () => {
  if (priceUpdateUnsubscribe) {
    priceUpdateUnsubscribe()
  }
  
  const pairs = watchlistAssets.value.map(a => a.pair)
  await marketDataService.subscribeToTickers(pairs)
  
  priceUpdateUnsubscribe = marketDataService.subscribeToPrices((pair, tickerData) => {
    updateAssetPrice(pair, tickerData)
  })
}

const loadPortfolioAssets = async () => {
  try {
    const portfolio = await accountService.getPortfolioWithValues()
    const holdings = portfolio.assets || []
    const tokenAssets = holdings
      .filter(h => h.asset !== 'USD' && h.amount > 0)
      .map(h => h.asset)
      .slice(0, 2)
    return tokenAssets
  } catch (error) {
    console.error('[Watchlist] Failed to load portfolio:', error)
    return []
  }
}

const loadSavedWatchlist = () => {
  try {
    const saved = localStorage.getItem(WATCHLIST_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch (e) {
    console.error('[Watchlist] Failed to load saved watchlist:', e)
  }
  return null
}

const saveWatchlistToStorage = (assets) => {
  try {
    const toSave = assets.map(a => ({
      ticker: a.ticker,
      pair: a.pair,
      type: a.type
    }))
    localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(toSave))
  } catch (e) {
    console.error('[Watchlist] Failed to save watchlist:', e)
  }
}

const buildWatchlist = (customAssets = null) => {
  const assets = []
  
  if (customAssets && customAssets.length > 0) {
    for (const asset of customAssets) {
      const ticker = asset.ticker || asset
      assets.push({
        ticker: ticker,
        pair: `${ticker.toUpperCase()}USD`,
        symbol: ticker === 'BTC' ? '₿' : ticker === 'ETH' ? 'Ξ' : ticker === 'SOL' ? '◎' : ticker[0],
        type: assetTypeMap[ticker] || assetTypeMap.default,
        price: null,
        loading: true
      })
    }
    return assets
  }
  
  return [{
    ticker: 'BTC',
    pair: 'BTCUSD',
    symbol: '₿',
    type: 'Crypto Asset',
    price: null,
    loading: true
  }]
}

const initializeWatchlist = async () => {
  const savedWatchlist = loadSavedWatchlist()
  
  if (savedWatchlist) {
    watchlistAssets.value = buildWatchlist(savedWatchlist)
  } else {
    const tokenAssets = await loadPortfolioAssets()
    let assetsToShow = ['BTC']
    
    if (tokenAssets.length > 0) {
      const additionalTokens = tokenAssets.slice(0, 2)
      for (const token of additionalTokens) {
        if (!assetsToShow.includes(token)) {
          assetsToShow.push(token)
        }
      }
    }
    
    watchlistAssets.value = buildWatchlist(assetsToShow)
    saveWatchlistToStorage(watchlistAssets.value)
  }
  
  await subscribeToWatchlistPrices()
  
  for (const asset of watchlistAssets.value) {
    marketDataService.getTicker(asset.pair)
      .then(ticker => {
        if (ticker && ticker.last) {
          asset.price = formatPrice(ticker.last)
        }
      })
      .catch(error => {
        console.error(`Failed to load ${asset.pair}:`, error)
      })
      .finally(() => {
        asset.loading = false
      })
  }
}

const loadAvailableAssets = async () => {
  try {
    const assets = await tradingService.getAssets()
    availableAssets.value = assets.filter(a => a !== 'USD')
  } catch (error) {
    console.error('[Watchlist] Failed to load assets:', error)
    availableAssets.value = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOT', 'LINK', 'MATIC']
  }
}

const openEditModal = () => {
  selectedAssetToAdd.value = ''
  editModalOpen.value = true
}

const closeEditModal = () => {
  editModalOpen.value = false
}

const isAssetInWatchlist = (asset) => {
  return watchlistAssets.value.some(a => a.ticker === asset)
}

const canRemove = (asset) => {
  return !PROTECTED_ASSETS.includes(asset.ticker)
}

const addAsset = async () => {
  if (!selectedAssetToAdd.value) return
  if (isAssetInWatchlist(selectedAssetToAdd.value)) return
  
  const newAsset = {
    ticker: selectedAssetToAdd.value,
    pair: `${selectedAssetToAdd.value}USD`,
    symbol: selectedAssetToAdd.value[0],
    type: assetTypeMap[selectedAssetToAdd.value] || assetTypeMap.default,
    price: null,
    loading: true
  }
  
  watchlistAssets.value.push(newAsset)
  
  try {
    await marketDataService.subscribeToTicker(newAsset.pair)
    const ticker = await marketDataService.getTicker(newAsset.pair)
    if (ticker && ticker.last) {
      newAsset.price = formatPrice(ticker.last)
    }
  } catch (error) {
    console.error(`Failed to load ${newAsset.pair}:`, error)
  } finally {
    newAsset.loading = false
  }
  
  selectedAssetToAdd.value = ''
}

const removeAsset = async (ticker) => {
  if (PROTECTED_ASSETS.includes(ticker)) return
  const index = watchlistAssets.value.findIndex(a => a.ticker === ticker)
  if (index !== -1) {
    const removed = watchlistAssets.value[index]
    watchlistAssets.value.splice(index, 1)
    await marketDataService.unsubscribeFromTicker(removed.pair)
  }
}

const saveWatchlist = () => {
  saveWatchlistToStorage(watchlistAssets.value)
  subscribeToWatchlistPrices()
  
  // Refresh prices after saving
  watchlistAssets.value.forEach(asset => {
    asset.loading = true
    marketDataService.getTicker(asset.pair).then(ticker => {
      if (ticker && ticker.last) {
        asset.price = formatPrice(ticker.last)
      }
    }).catch(console.error).finally(() => {
      asset.loading = false
    })
  })
  
  closeEditModal()
}

const resetToDefault = () => {
  const defaultAssets = ['BTC']
  watchlistAssets.value = buildWatchlist(defaultAssets)
  saveWatchlistToStorage(watchlistAssets.value)
  subscribeToWatchlistPrices()
  
  // Refresh prices after reset
  watchlistAssets.value.forEach(asset => {
    asset.loading = true
    marketDataService.getTicker(asset.pair).then(ticker => {
      if (ticker && ticker.last) {
        asset.price = formatPrice(ticker.last)
      }
    }).catch(console.error).finally(() => {
      asset.loading = false
    })
  })
  
  closeEditModal()
}

watch(watchlistAssets, () => {
  subscribeToWatchlistPrices()
}, { deep: true })

onMounted(async () => {
  await marketDataService.init()
  await loadAvailableAssets()
  await initializeWatchlist()
})

onUnmounted(async () => {
  if (priceUpdateUnsubscribe) {
    priceUpdateUnsubscribe()
  }
  // Unsubscribe from all active tickers
  const activeSubs = marketDataService.getActiveSubscriptions()
  for (const pair of activeSubs) {
    await marketDataService.unsubscribeFromTicker(pair)
  }
})
</script>