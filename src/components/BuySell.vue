<template>
  <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-4 md:p-6 h-full">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-sm font-semibold text-white uppercase tracking-wider">Quick Trade</h3>
      <span class="text-[10px] text-slate-400 bg-slate-700/50 px-2 py-0.5 rounded font-mono">PAPER MODE</span>
    </div>
    
    <div class="space-y-4">
      <!-- Asset Selector with Search -->
      <div>
        <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Asset</label>
        <div class="relative">
          <div class="relative">
            <input 
              ref="assetInput"
              v-model="assetSearch"
              type="text"
              class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono pr-8"
              placeholder="Search asset..."
              @focus="showDropdown = true"
              @input="onSearchInput"
              @keydown.down="onArrowDown"
              @keydown.up="onArrowUp"
              @keydown.enter="onEnter"
            >
            <button 
              v-if="assetSearch && assetSearch !== selectedAsset"
              @click="clearSearch"
              class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
            >
              ✕
            </button>
          </div>
          <div v-if="showDropdown && filteredAssets.length > 0" class="absolute z-10 w-full mt-1 bg-slate-900 border border-slate-700 rounded-lg max-h-48 overflow-y-auto shadow-lg">
            <div 
              v-for="(asset, index) in filteredAssets" 
              :key="asset"
              @mousedown.prevent="selectAsset(asset)"
              class="px-3 py-2 text-sm text-white hover:bg-slate-800 cursor-pointer font-mono transition-colors"
              :class="{'bg-cyan-500/20 text-cyan-400': selectedAsset === asset, 'bg-slate-800/50': highlightedIndex === index}"
            >
              {{ asset }}
            </div>
          </div>
        </div>
      </div>
      
      <!-- Order Type Toggle -->
      <div>
        <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Order Type</label>
        <div class="flex gap-2">
          <button 
            @click="orderType = 'market'"
            :class="orderType === 'market' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500' : 'bg-slate-900 text-slate-400 border-slate-700'"
            class="flex-1 px-3 py-2 rounded-lg cursor-pointer border text-sm font-mono transition-all"
          >
            Market
          </button>
          <button 
            @click="orderType = 'limit'"
            :class="orderType === 'limit' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500' : 'bg-slate-900 text-slate-400 border-slate-700'"
            class="flex-1 px-3 py-2 rounded-lg cursor-pointer border text-sm font-mono transition-all"
          >
            Limit
          </button>
        </div>
      </div>
      
      <!-- USD Amount -->
      <div>
        <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Amount (USD)</label>
        <div class="relative">
          <input 
            v-model="usdAmountInput"
            type="text" 
            inputmode="decimal"
            class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
            placeholder="0.00"
            @input="validateUsdAmountInput"
            @blur="validateUsdAmountBlur"
          >
          <div class="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
            <button 
              @click="adjustUsdAmount(-10)"
              class="text-slate-400 hover:text-cyan-400 transition-colors text-xs font-mono px-1"
            >
              −10
            </button>
            <button 
              @click="adjustUsdAmount(10)"
              class="text-slate-400 hover:text-cyan-400 transition-colors text-xs font-mono px-1"
            >
              +10
            </button>
          </div>
        </div>
        <div class="flex justify-between mt-1">
          <button 
            @click="setUsdPercent(25)"
            class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
            :disabled="!availableBalance"
          >
            25%
          </button>
          <button 
            @click="setUsdPercent(50)"
            class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
            :disabled="!availableBalance"
          >
            50%
          </button>
          <button 
            @click="setUsdPercent(75)"
            class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
            :disabled="!availableBalance"
          >
            75%
          </button>
          <button 
            @click="setUsdPercent(100)"
            class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
            :disabled="!availableBalance"
          >
            Max
          </button>
        </div>
        <div v-if="availableBalance" class="text-[10px] font-mono text-slate-500 mt-1">
          Available: ${{ formatNumber(availableBalance) }}
        </div>
      </div>
      
      <!-- Limit Price (only for limit orders) -->
      <div v-if="orderType === 'limit'">
        <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Limit Price (USD)</label>
        <input 
          v-model="limitPriceInput"
          type="text"
          inputmode="decimal"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
          placeholder="0.00"
          @input="validateLimitPriceInput"
          @blur="validateLimitPriceBlur"
        >
      </div>
      
      <!-- Order Preview -->
      <div class="bg-slate-900/50 rounded-lg p-3 border border-slate-700">
        <div class="flex justify-between text-xs">
          <span class="text-slate-400">You will {{ orderType === 'market' ? 'receive' : 'buy/sell' }}</span>
          <span class="text-white font-mono">
            <span v-if="isLoadingPrice" class="animate-pulse">...</span>
            <span v-else>{{ estimatedVolume }} {{ getAssetSymbol() }}</span>
          </span>
        </div>
        <div v-if="orderType === 'market'" class="flex justify-between text-xs mt-1">
          <span class="text-slate-400">At current price</span>
          <span class="text-white font-mono">
            <span v-if="isLoadingPrice" class="animate-pulse">...</span>
            <span v-else>${{ formatNumber(currentPrice) }}</span>
          </span>
        </div>
        <div v-else class="flex justify-between text-xs mt-1">
          <span class="text-slate-400">Limit price</span>
          <span class="text-white font-mono">${{ formatNumber(limitPrice) }}</span>
        </div>
        <div class="flex justify-between text-xs mt-1">
          <span class="text-slate-400">Total cost</span>
          <span class="text-white font-mono">${{ formatNumber(usdAmount) }}</span>
        </div>
      </div>
      
      <!-- Action Buttons -->
      <div class="flex gap-3 pt-2">
        <button 
          @click="executeOrder('buy')" 
          :disabled="isExecuting || usdAmount <= 0 || (orderType === 'limit' && limitPrice <= 0)"
          class="flex-1 bg-emerald-500/10 cursor-pointer hover:bg-emerald-500/20 text-emerald-400 font-mono font-semibold py-2 rounded-lg border border-emerald-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider"
        >
          {{ isExecuting ? '...' : 'Buy' }}
        </button>
        <button 
          @click="executeOrder('sell')" 
          :disabled="isExecuting || usdAmount <= 0 || (orderType === 'limit' && limitPrice <= 0)"
          class="flex-1 bg-rose-500/10 cursor-pointer hover:bg-rose-500/20 text-rose-400 font-mono font-semibold py-2 rounded-lg border border-rose-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider"
        >
          {{ isExecuting ? '...' : 'Sell' }}
        </button>
      </div>
      
      <!-- Status Message -->
      <div v-if="statusMessage" class="text-xs font-mono text-center p-2 rounded-lg" :class="statusType === 'error' ? 'text-rose-400 bg-rose-500/10 border border-rose-500/20' : 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'">
        {{ statusMessage }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useToast } from '../composables/useToast'
import { tradingService } from '../services/trading.service'
import { accountService } from '../services/account.service'
import { marketDataService } from '../services/marketData.service'

const { show: showToast } = useToast()
const selectedAsset = ref('BTC')
const assetSearch = ref('')
const assetInput = ref(null)
const showDropdown = ref(false)
const allAssets = ref([])
const filteredAssets = ref([])
const highlightedIndex = ref(-1)
const orderType = ref('market')
const usdAmount = ref(100)
const usdAmountInput = ref('100')
const limitPrice = ref(0)
const limitPriceInput = ref('')
const isExecuting = ref(false)
const statusMessage = ref('')
const statusType = ref('')
const availableBalance = ref(0)
const currentPrice = ref(0)
const isLoadingAssets = ref(true)

const formatNumber = (num) => {
  if (num === undefined || num === null || isNaN(num)) return '0.00'
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const getAssetSymbol = () => {
  return selectedAsset.value
}

const getTradingPair = (asset) => {
  return `${asset}USD`
}

const estimatedVolume = computed(() => {
  if (orderType.value === 'limit' && limitPrice.value > 0) {
    const volume = usdAmount.value / limitPrice.value
    return volume.toFixed(8)
  }
  if (currentPrice.value <= 0) return '0.00000000'
  const volume = usdAmount.value / currentPrice.value
  return volume.toFixed(8)
})

// USD Amount Validation
const validateUsdAmountInput = () => {
  let value = usdAmountInput.value
  if (value === '' || value === '-') return
  value = value.replace(/[^\d.-]/g, '')
  const parts = value.split('.')
  if (parts.length > 2) {
    value = parts[0] + '.' + parts.slice(1).join('')
  }
  usdAmountInput.value = value
}

const validateUsdAmountBlur = () => {
  let num = parseFloat(usdAmountInput.value)
  if (isNaN(num)) {
    num = 0
  }
  if (num < 0) {
    num = 0
  }
  const max = availableBalance.value > 0 ? availableBalance.value : 1000000
  if (num > max) {
    num = max
    showToast('Amount Adjusted', `Amount capped at $${formatNumber(max)}`, 'info')
  }
  usdAmount.value = parseFloat(num.toFixed(2))
  usdAmountInput.value = usdAmount.value.toString()
}

// Limit Price Validation
const validateLimitPriceInput = () => {
  let value = limitPriceInput.value
  if (value === '' || value === '-') return
  value = value.replace(/[^\d.-]/g, '')
  const parts = value.split('.')
  if (parts.length > 2) {
    value = parts[0] + '.' + parts.slice(1).join('')
  }
  limitPriceInput.value = value
}

const validateLimitPriceBlur = () => {
  let num = parseFloat(limitPriceInput.value)
  if (isNaN(num)) {
    num = 0
  }
  if (num < 0) {
    num = 0
  }
  limitPrice.value = parseFloat(num.toFixed(2))
  limitPriceInput.value = limitPrice.value.toString()
}

const adjustUsdAmount = (delta) => {
  let newVal = usdAmount.value + delta
  if (newVal < 0) newVal = 0
  const max = availableBalance.value > 0 ? availableBalance.value : 1000000
  if (newVal > max) newVal = max
  usdAmount.value = parseFloat(newVal.toFixed(2))
  usdAmountInput.value = usdAmount.value.toString()
}

const setUsdPercent = (percent) => {
  if (!availableBalance.value) return
  const amount = availableBalance.value * (percent / 100)
  usdAmount.value = parseFloat(amount.toFixed(2))
  usdAmountInput.value = usdAmount.value.toString()
}

const filterAssets = () => {
  const search = assetSearch.value.toUpperCase()
  if (!search) {
    filteredAssets.value = allAssets.value
  } else {
    filteredAssets.value = allAssets.value.filter(asset => 
      asset.toUpperCase().includes(search)
    )
  }
  highlightedIndex.value = -1
}

const onSearchInput = () => {
  filterAssets()
  showDropdown.value = true
}

const onArrowDown = () => {
  if (highlightedIndex.value < filteredAssets.value.length - 1) {
    highlightedIndex.value++
  }
}

const onArrowUp = () => {
  if (highlightedIndex.value > 0) {
    highlightedIndex.value--
  }
}

const onEnter = () => {
  if (highlightedIndex.value >= 0 && filteredAssets.value[highlightedIndex.value]) {
    selectAsset(filteredAssets.value[highlightedIndex.value])
  }
}

const clearSearch = () => {
  assetSearch.value = ''
  filterAssets()
  showDropdown.value = true
  nextTick(() => {
    assetInput.value?.focus()
  })
}

const selectAsset = (asset) => {
  selectedAsset.value = asset
  assetSearch.value = asset
  showDropdown.value = false
  highlightedIndex.value = -1
  refreshData()
}

const loadAssets = async () => {
  isLoadingAssets.value = true
  try {
    const assets = await tradingService.getAssets()
    allAssets.value = assets
    filteredAssets.value = assets
    
    if (assets.includes('BTC')) {
      selectedAsset.value = 'BTC'
      assetSearch.value = 'BTC'
    } else if (assets.includes('ETH')) {
      selectedAsset.value = 'ETH'
      assetSearch.value = 'ETH'
    } else if (assets.includes('SOL')) {
      selectedAsset.value = 'SOL'
      assetSearch.value = 'SOL'
    } else if (assets.length > 0) {
      selectedAsset.value = assets[0]
      assetSearch.value = assets[0]
    }
    
    await refreshData()
  } catch (error) {
    console.error('[BuySell] Failed to load assets:', error)
    const fallback = ['BTC', 'ETH', 'SOL']
    allAssets.value = fallback
    filteredAssets.value = fallback
    selectedAsset.value = 'BTC'
    assetSearch.value = 'BTC'
  } finally {
    isLoadingAssets.value = false
  }
}

const isLoadingPrice = ref(false)

const refreshData = async () => {
  try {
    const balance = await accountService.getRawBalance('paper')
    availableBalance.value = balance.USD || balance.USDT || 0
    
    const tradingPair = getTradingPair(selectedAsset.value)
    console.log('[BuySell] Fetching price for:', tradingPair)
    
    isLoadingPrice.value = true
    
    // Request ticker and wait for it to have a valid price
    const ticker = await marketDataService.getTicker(tradingPair)
    
    // If ticker.last is null or 0, wait a bit and try again (max 3 attempts)
    let attempts = 0
    let price = ticker.last
    
    while ((!price || price === 0) && attempts < 3) {
      console.log(`[BuySell] Price not ready, attempt ${attempts + 1}/3`)
      await new Promise(resolve => setTimeout(resolve, 500))
      const retryTicker = await marketDataService.getTicker(tradingPair)
      price = retryTicker.last
      attempts++
    }
    
    currentPrice.value = price || 0
    console.log('[BuySell] Price loaded:', currentPrice.value)
    
  } catch (error) {
    console.error('[BuySell] Failed to refresh data:', error)
    availableBalance.value = 0
    currentPrice.value = 0
  } finally {
    isLoadingPrice.value = false
  }
}

const executeOrder = async (side) => {
  if (usdAmount.value <= 0) {
    statusMessage.value = 'Please enter a valid amount'
    statusType.value = 'error'
    setTimeout(() => { statusMessage.value = '' }, 3000)
    return
  }
  
  if (orderType.value === 'market' && currentPrice.value <= 0) {
    statusMessage.value = 'Unable to get current price'
    statusType.value = 'error'
    setTimeout(() => { statusMessage.value = '' }, 3000)
    return
  }
  
  if (orderType.value === 'limit' && limitPrice.value <= 0) {
    statusMessage.value = 'Please enter a valid limit price'
    statusType.value = 'error'
    setTimeout(() => { statusMessage.value = '' }, 3000)
    return
  }
  
  isExecuting.value = true
  statusMessage.value = ''
  
  try {
    const orderPair = getTradingPair(selectedAsset.value)
    const volume = parseFloat(estimatedVolume.value)
    const price = orderType.value === 'limit' ? limitPrice.value : null
    
    let result
    if (side === 'buy') {
      result = await tradingService.buy(orderPair, volume, orderType.value, price)
      showToast('Order Executed', `${orderType.value.toUpperCase()} buy: ${volume.toFixed(8)} ${selectedAsset.value} for $${formatNumber(usdAmount.value)}`, 'success')
    } else {
      result = await tradingService.sell(orderPair, volume, orderType.value, price)
      showToast('Order Executed', `${orderType.value.toUpperCase()} sell: ${volume.toFixed(8)} ${selectedAsset.value} for $${formatNumber(usdAmount.value)}`, 'success')
    }
    
    statusMessage.value = `✓ Order placed! ID: ${result.id}`
    statusType.value = 'success'
    
    await refreshData()
    
    setTimeout(() => { statusMessage.value = '' }, 3000)
  } catch (error) {
    console.error('Order failed:', error)
    statusMessage.value = `✗ Error: ${error.message}`
    statusType.value = 'error'
    setTimeout(() => { statusMessage.value = '' }, 3000)
    showToast('Order Failed', error.message, 'error')
  } finally {
    isExecuting.value = false
  }
}

// Close dropdown when clicking outside
const handleClickOutside = (event) => {
  if (assetInput.value && !assetInput.value.contains(event.target)) {
    showDropdown.value = false
  }
}

watch(selectedAsset, async () => {
  await refreshData()
})

onMounted(() => {
  loadAssets()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>