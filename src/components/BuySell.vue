<template>
  <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-4 h-full">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-sm font-semibold text-white uppercase tracking-wider">Quick Trade</h3>
      <span class="text-[10px] text-slate-400 bg-slate-700/50 px-2 py-0.5 rounded font-mono">PAPER MODE</span>
    </div>
    
    <div class="space-y-4">
      <!-- Asset Selector (Common for both tabs) -->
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
      
      <!-- Tab Navigation -->
      <div class="flex gap-2 border-b border-slate-700">
        <button 
          @click="activeTab = 'buy'"
          :class="activeTab === 'buy' ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-slate-400 hover:text-slate-300'"
          class="px-4 py-2 text-sm font-mono cursor-pointer transition-all"
        >
          Buy
        </button>
        <button 
          @click="activeTab = 'sell'"
          :class="activeTab === 'sell' ? 'text-rose-400 border-b-2 border-rose-400' : 'text-slate-400 hover:text-slate-300'"
          class="px-4 py-2 text-sm font-mono cursor-pointer transition-all"
        >
          Sell
        </button>
      </div>
      
      <!-- Buy Tab Content -->
      <div v-if="activeTab === 'buy'">
        <!-- Order Type Toggle -->
        <div>
          <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Order Type</label>
          <div class="flex gap-2 mb-3">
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
        
        <!-- USD Amount (Buy uses USD) -->
        <div>
          <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Amount (USD)</label>
          <div class="relative">
            <input 
              v-model="buyUsdAmountInput"
              type="text" 
              inputmode="decimal"
              class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
              placeholder="0.00"
              @input="validateBuyUsdAmountInput"
              @blur="validateBuyUsdAmountBlur"
            >
            <div class="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
              <button 
                @click="adjustBuyUsdAmount(-10)"
                class="text-slate-400 hover:text-cyan-400 transition-colors text-xs font-mono px-1"
              >
                −10
              </button>
              <button 
                @click="adjustBuyUsdAmount(10)"
                class="text-slate-400 hover:text-cyan-400 transition-colors text-xs font-mono px-1"
              >
                +10
              </button>
            </div>
          </div>
          <div class="flex justify-between mt-1">
            <button 
              @click="setBuyUsdPercent(25)"
              class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
              :disabled="!usdBalance"
            >
              25%
            </button>
            <button 
              @click="setBuyUsdPercent(50)"
              class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
              :disabled="!usdBalance"
            >
              50%
            </button>
            <button 
              @click="setBuyUsdPercent(75)"
              class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
              :disabled="!usdBalance"
            >
              75%
            </button>
            <button 
              @click="setBuyUsdPercent(100)"
              class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
              :disabled="!usdBalance"
            >
              Max
            </button>
          </div>
          <div v-if="usdBalance" class="text-[10px] font-mono text-slate-500 mt-1 mb-2">
            Available USD: ${{ formatNumber(usdBalance) }}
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
        <div class="bg-slate-900/50 rounded-lg p-3 my-3 border border-slate-700">
          <div class="flex justify-between text-xs">
            <span class="text-slate-400">You will receive</span>
            <span class="text-white font-mono">
              <span v-if="isLoadingPrice" class="animate-pulse">...</span>
              <span v-else>{{ buyEstimatedVolume }} {{ selectedAsset }}</span>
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
            <span class="text-white font-mono">${{ formatNumber(buyUsdAmount) }}</span>
          </div>
        </div>
        
        <!-- Buy Button -->
        <button 
          @click="executeBuy" 
          :disabled="isExecuting || buyUsdAmount <= 0 || (orderType === 'limit' && limitPrice <= 0) || (usdBalance > 0 && buyUsdAmount > usdBalance)"
          class="w-full bg-emerald-500/10 cursor-pointer hover:bg-emerald-500/20 text-emerald-400 font-mono font-semibold py-2 rounded-lg border border-emerald-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider"
        >
          {{ isExecuting ? '...' : `Buy ${selectedAsset}` }}
        </button>
      </div>
      
      <!-- Sell Tab Content -->
      <div v-if="activeTab === 'sell'">
        <!-- Order Type Toggle -->
        <div>
          <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Order Type</label>
          <div class="flex gap-2 mb-3">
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
        
        <!-- Token Amount (Sell uses token balance) -->
        <div>
          <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Amount ({{ selectedAsset }})</label>
          <div class="relative">
            <input 
              v-model="sellTokenAmountInput"
              type="text" 
              inputmode="decimal"
              class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
              placeholder="0.00"
              @input="validateSellTokenAmountInput"
              @blur="validateSellTokenAmountBlur"
            >
            <div class="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
              <button 
                @click="adjustSellTokenAmount(-0.1)"
                class="text-slate-400 hover:text-cyan-400 transition-colors text-xs font-mono px-1"
              >
                −0.1
              </button>
              <button 
                @click="adjustSellTokenAmount(0.1)"
                class="text-slate-400 hover:text-cyan-400 transition-colors text-xs font-mono px-1"
              >
                +0.1
              </button>
            </div>
          </div>
          <div class="flex justify-between mt-1">
            <button 
              @click="setSellTokenPercent(25)"
              class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
              :disabled="tokenBalance === null || tokenBalance === undefined"
            >
              25%
            </button>
            <button 
              @click="setSellTokenPercent(50)"
              class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
              :disabled="tokenBalance === null || tokenBalance === undefined"
            >
              50%
            </button>
            <button 
              @click="setSellTokenPercent(75)"
              class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
              :disabled="tokenBalance === null || tokenBalance === undefined"
            >
              75%
            </button>
            <button 
              @click="setSellTokenPercent(100)"
              class="text-[10px] font-mono text-slate-500 hover:text-cyan-400 transition-colors"
              :disabled="tokenBalance === null || tokenBalance === undefined"
            >
              Max
            </button>
          </div>
          <div v-if="tokenBalance !== null && tokenBalance !== undefined" class="text-[10px] font-mono text-slate-500 mt-1 mb-2">
            Available {{ selectedAsset }}: {{ formatNumber(tokenBalance, 8) }}
          </div>
          <div v-else class="text-[10px] font-mono text-slate-500 mt-1 animate-pulse">
            Loading balance...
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
        <div class="bg-slate-900/50 rounded-lg p-3 border border-slate-700 my-3">
          <div class="flex justify-between text-xs">
            <span class="text-slate-400">You will receive</span>
            <span class="text-white font-mono">
              <span v-if="isLoadingPrice" class="animate-pulse">...</span>
              <span v-else>${{ formatNumber(sellEstimatedUsdValue) }}</span>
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
            <span class="text-slate-400">Amount to sell</span>
            <span class="text-white font-mono">{{ formatNumber(sellTokenAmount, 8) }} {{ selectedAsset }}</span>
          </div>
        </div>
        
        <!-- Sell Button -->
        <button 
          @click="executeSell" 
          :disabled="isExecuting || sellTokenAmount <= 0 || (orderType === 'limit' && limitPrice <= 0) || (tokenBalance !== null && tokenBalance !== undefined && sellTokenAmount > tokenBalance) || tokenBalance === null || tokenBalance === 0"
          class="w-full bg-rose-500/10 cursor-pointer hover:bg-rose-500/20 text-rose-400 font-mono font-semibold py-2 rounded-lg border border-rose-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider"
        >
          {{ isExecuting ? '...' : (tokenBalance === null ? 'Loading...' : `Sell ${selectedAsset}`) }}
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
const activeTab = ref('buy') // 'buy' or 'sell'

// Asset selection
const selectedAsset = ref('BTC')
const assetSearch = ref('')
const assetInput = ref(null)
const showDropdown = ref(false)
const allAssets = ref([])
const filteredAssets = ref([])
const highlightedIndex = ref(-1)

// Order type (common for both tabs)
const orderType = ref('market')
const limitPrice = ref(0)
const limitPriceInput = ref('')

// Buy tab state
const buyUsdAmount = ref(100)
const buyUsdAmountInput = ref('100')

// Sell tab state - start with a reasonable default (will be capped by balance when loaded)
const sellTokenAmount = ref(0.1)
const sellTokenAmountInput = ref('0.1')

// Shared state
const isExecuting = ref(false)
const statusMessage = ref('')
const statusType = ref('')
const currentPrice = ref(0)
const isLoadingAssets = ref(true)
const isLoadingPrice = ref(false)

// Balances - initialize as null to distinguish between "not loaded" and "zero"
const usdBalance = ref(null)
const tokenBalance = ref(null)

const formatNumber = (num, decimals = 2) => {
  if (num === undefined || num === null || isNaN(num)) return '0.00'
  return num.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

const getAssetSymbol = () => selectedAsset.value

const getTradingPair = (asset) => `${asset}USD`

// Buy tab calculations
const buyEstimatedVolume = computed(() => {
  const price = orderType.value === 'limit' && limitPrice.value > 0 ? limitPrice.value : currentPrice.value
  if (price <= 0) return '0.00000000'
  const volume = buyUsdAmount.value / price
  return volume.toFixed(8)
})

// Sell tab calculations
const sellEstimatedUsdValue = computed(() => {
  const price = orderType.value === 'limit' && limitPrice.value > 0 ? limitPrice.value : currentPrice.value
  if (price <= 0) return '0.00'
  const value = sellTokenAmount.value * price
  return value.toFixed(2)
})

// Buy USD Amount Validation
const validateBuyUsdAmountInput = () => {
  let value = buyUsdAmountInput.value
  if (value === '' || value === '-') return
  value = value.replace(/[^\d.-]/g, '')
  const parts = value.split('.')
  if (parts.length > 2) {
    value = parts[0] + '.' + parts.slice(1).join('')
  }
  buyUsdAmountInput.value = value
}

const validateBuyUsdAmountBlur = () => {
  let num = parseFloat(buyUsdAmountInput.value)
  if (isNaN(num)) num = 0
  if (num < 0) num = 0
  if (usdBalance.value && num > usdBalance.value) num = usdBalance.value
  buyUsdAmount.value = parseFloat(num.toFixed(2))
  buyUsdAmountInput.value = buyUsdAmount.value.toString()
}

const adjustBuyUsdAmount = (delta) => {
  let newVal = buyUsdAmount.value + delta
  if (newVal < 0) newVal = 0
  if (usdBalance.value && newVal > usdBalance.value) newVal = usdBalance.value
  buyUsdAmount.value = parseFloat(newVal.toFixed(2))
  buyUsdAmountInput.value = buyUsdAmount.value.toString()
}

const setBuyUsdPercent = (percent) => {
  if (!usdBalance.value) return
  const amount = usdBalance.value * (percent / 100)
  buyUsdAmount.value = parseFloat(amount.toFixed(2))
  buyUsdAmountInput.value = buyUsdAmount.value.toString()
}

// Sell Token Amount Validation
const validateSellTokenAmountInput = () => {
  let value = sellTokenAmountInput.value
  if (value === '' || value === '-') return
  value = value.replace(/[^\d.-]/g, '')
  const parts = value.split('.')
  if (parts.length > 2) {
    value = parts[0] + '.' + parts.slice(1).join('')
  }
  sellTokenAmountInput.value = value
}

const validateSellTokenAmountBlur = () => {
  let num = parseFloat(sellTokenAmountInput.value)
  if (isNaN(num)) num = 0
  if (num < 0) num = 0
  if (tokenBalance.value && num > tokenBalance.value) num = tokenBalance.value
  sellTokenAmount.value = parseFloat(num.toFixed(8))
  sellTokenAmountInput.value = sellTokenAmount.value.toString()
}

const adjustSellTokenAmount = (delta) => {
  let newVal = sellTokenAmount.value + delta
  if (newVal < 0) newVal = 0
  if (tokenBalance.value && newVal > tokenBalance.value) newVal = tokenBalance.value
  sellTokenAmount.value = parseFloat(newVal.toFixed(8))
  sellTokenAmountInput.value = sellTokenAmount.value.toString()
}

const setSellTokenPercent = (percent) => {
  if (!tokenBalance.value && tokenBalance.value !== 0) return
  const amount = tokenBalance.value * (percent / 100)
  sellTokenAmount.value = parseFloat(amount.toFixed(8))
  sellTokenAmountInput.value = sellTokenAmount.value.toString()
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
  if (isNaN(num)) num = 0
  if (num < 0) num = 0
  limitPrice.value = parseFloat(num.toFixed(2))
  limitPriceInput.value = limitPrice.value.toString()
}

// Asset selection logic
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
  refreshBalances()
  refreshPrice()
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
    } else if (assets.length > 0) {
      selectedAsset.value = assets[0]
      assetSearch.value = assets[0]
    }
    
    await refreshBalances()
    await refreshPrice()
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

const refreshBalances = async () => {
  try {
    const balance = await accountService.getRawBalance('paper')
    usdBalance.value = balance.USD || balance.USDT || 0
    tokenBalance.value = balance[selectedAsset.value] || 0
    
    // Validate current amounts against balances
    if (usdBalance.value && buyUsdAmount.value > usdBalance.value) {
      buyUsdAmount.value = usdBalance.value
      buyUsdAmountInput.value = buyUsdAmount.value.toString()
    }
    
    // For sell tab, cap the token amount if it exceeds balance
    if (tokenBalance.value !== undefined && tokenBalance.value !== null) {
      if (sellTokenAmount.value > tokenBalance.value) {
        sellTokenAmount.value = tokenBalance.value
        sellTokenAmountInput.value = sellTokenAmount.value.toString()
      }
      // If balance is 0, set sell amount to 0
      if (tokenBalance.value === 0 && sellTokenAmount.value > 0) {
        sellTokenAmount.value = 0
        sellTokenAmountInput.value = '0'
      }
    }
  } catch (error) {
    console.error('[BuySell] Failed to refresh balances:', error)
    usdBalance.value = 0
    tokenBalance.value = 0
  }
}

const refreshPrice = async () => {
  try {
    const tradingPair = getTradingPair(selectedAsset.value)
    console.log('[BuySell] Fetching price for:', tradingPair)
    
    isLoadingPrice.value = true
    
    const ticker = await marketDataService.getTicker(tradingPair)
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
    console.error('[BuySell] Failed to refresh price:', error)
    currentPrice.value = 0
  } finally {
    isLoadingPrice.value = false
  }
}

const executeBuy = async () => {
  if (buyUsdAmount.value <= 0) {
    statusMessage.value = 'Please enter a valid amount'
    statusType.value = 'error'
    setTimeout(() => { statusMessage.value = '' }, 3000)
    return
  }
  
  if (usdBalance.value && buyUsdAmount.value > usdBalance.value) {
    statusMessage.value = `Insufficient USD balance. Available: $${formatNumber(usdBalance.value)}`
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
    const volume = parseFloat(buyEstimatedVolume.value)
    const price = orderType.value === 'limit' ? limitPrice.value : null
    
    const result = await tradingService.buy(orderPair, volume, orderType.value, price)
    
    showToast('Order Executed', `${orderType.value.toUpperCase()} buy: ${volume.toFixed(8)} ${selectedAsset.value} for $${formatNumber(buyUsdAmount.value)}`, 'success')
    
    statusMessage.value = `✓ Buy order placed! ID: ${result.id}`
    statusType.value = 'success'
    
    await refreshBalances()
    await refreshPrice()
    
    setTimeout(() => { statusMessage.value = '' }, 3000)
  } catch (error) {
    console.error('Buy order failed:', error)
    statusMessage.value = `✗ Error: ${error.message}`
    statusType.value = 'error'
    setTimeout(() => { statusMessage.value = '' }, 3000)
    showToast('Order Failed', error.message, 'error')
  } finally {
    isExecuting.value = false
  }
}

const executeSell = async () => {
  if (sellTokenAmount.value <= 0) {
    statusMessage.value = 'Please enter a valid amount'
    statusType.value = 'error'
    setTimeout(() => { statusMessage.value = '' }, 3000)
    return
  }
  
  if (tokenBalance.value !== null && tokenBalance.value !== undefined && sellTokenAmount.value > tokenBalance.value) {
    statusMessage.value = `Insufficient ${selectedAsset.value} balance. Available: ${formatNumber(tokenBalance.value, 8)} ${selectedAsset.value}`
    statusType.value = 'error'
    setTimeout(() => { statusMessage.value = '' }, 3000)
    return
  }
  
  if (tokenBalance.value === 0) {
    statusMessage.value = `No ${selectedAsset.value} balance to sell`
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
    const price = orderType.value === 'limit' ? limitPrice.value : null
    
    const result = await tradingService.sell(orderPair, sellTokenAmount.value, orderType.value, price)
    
    showToast('Order Executed', `${orderType.value.toUpperCase()} sell: ${sellTokenAmount.value.toFixed(8)} ${selectedAsset.value} for $${formatNumber(sellEstimatedUsdValue.value)}`, 'success')
    
    statusMessage.value = `✓ Sell order placed! ID: ${result.id}`
    statusType.value = 'success'
    
    await refreshBalances()
    await refreshPrice()
    
    setTimeout(() => { statusMessage.value = '' }, 3000)
  } catch (error) {
    console.error('Sell order failed:', error)
    statusMessage.value = `✗ Error: ${error.message}`
    statusType.value = 'error'
    setTimeout(() => { statusMessage.value = '' }, 3000)
    showToast('Order Failed', error.message, 'error')
  } finally {
    isExecuting.value = false
  }
}

// Handle click outside dropdown
const handleClickOutside = (event) => {
  if (assetInput.value && !assetInput.value.contains(event.target)) {
    showDropdown.value = false
  }
}

// Watch for asset changes
watch(selectedAsset, async () => {
  await refreshBalances()
  await refreshPrice()
})

onMounted(() => {
  loadAssets()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>