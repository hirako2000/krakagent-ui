<template>
  <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-4 md:p-6 h-full">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-sm font-semibold text-white uppercase tracking-wider">Quick Trade</h3>
      <span class="text-[10px] text-slate-400 bg-slate-700/50 px-2 py-0.5 rounded font-mono">PAPER MODE</span>
    </div>
    
    <div class="space-y-4">
      <!-- Asset Selector -->
      <div>
        <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Asset</label>
        <select v-model="selectedAsset" @change="refreshData" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono">
          <option v-for="asset in SUPPORTED_ASSETS" :key="asset.pair" :value="asset.pair">
            {{ asset.pair }}
          </option>
        </select>
      </div>
      
      <!-- Order Type Toggle -->
      <div>
        <label class="block text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider">Order Type</label>
        <div class="flex gap-2">
          <button 
            @click="orderType = 'market'"
            :class="orderType === 'market' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500' : 'bg-slate-900 text-slate-400 border-slate-700'"
            class="flex-1 px-3 py-2 rounded-lg border text-sm font-mono transition-all"
          >
            Market
          </button>
          <button 
            @click="orderType = 'limit'"
            :class="orderType === 'limit' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500' : 'bg-slate-900 text-slate-400 border-slate-700'"
            class="flex-1 px-3 py-2 rounded-lg border text-sm font-mono transition-all"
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
            @blur="validateUsdAmount"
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
          v-model.number="limitPrice" 
          type="number" 
          step="0.01"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
          placeholder="0.00"
        >
      </div>
      
      <!-- Order Preview -->
      <div class="bg-slate-900/50 rounded-lg p-3 border border-slate-700">
        <div class="flex justify-between text-xs">
          <span class="text-slate-400">You will {{ orderType === 'market' ? 'receive' : 'buy/sell' }}</span>
          <span class="text-white font-mono">{{ estimatedVolume }} {{ getAssetSymbol() }}</span>
        </div>
        <div v-if="orderType === 'market'" class="flex justify-between text-xs mt-1">
          <span class="text-slate-400">At current price</span>
          <span class="text-white font-mono">${{ formatNumber(currentPrice) }}</span>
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
          class="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-mono font-semibold py-2 rounded-lg border border-emerald-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider"
        >
          {{ isExecuting ? '...' : 'Buy' }}
        </button>
        <button 
          @click="executeOrder('sell')" 
          :disabled="isExecuting || usdAmount <= 0 || (orderType === 'limit' && limitPrice <= 0)"
          class="flex-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-mono font-semibold py-2 rounded-lg border border-rose-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider"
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
import { ref, computed, watch, onMounted } from 'vue'
import { useToast } from '../composables/useToast'
import { tradingService } from '../services/trading.service'
import { accountService } from '../services/account.service'
import { marketDataService, SUPPORTED_ASSETS } from '../services/marketData.service'

const { show: showToast } = useToast()
const selectedAsset = ref(SUPPORTED_ASSETS[0]?.pair || 'BTCUSD')
const orderType = ref('market')
const usdAmount = ref(100)
const usdAmountInput = ref('100')
const limitPrice = ref(0)
const isExecuting = ref(false)
const statusMessage = ref('')
const statusType = ref('')
const availableBalance = ref(0)
const currentPrice = ref(0)

const formatNumber = (num) => {
  if (!num && num !== 0) return '0.00'
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const getAssetSymbol = () => {
  return selectedAsset.value.replace('USD', '')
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

const validateUsdAmount = () => {
  let num = parseFloat(usdAmountInput.value)
  if (isNaN(num)) num = 0
  if (num < 0) num = 0
  usdAmount.value = parseFloat(num.toFixed(2))
  usdAmountInput.value = usdAmount.value.toString()
}

const adjustUsdAmount = (delta) => {
  let newVal = usdAmount.value + delta
  if (newVal < 0) newVal = 0
  usdAmount.value = parseFloat(newVal.toFixed(2))
  usdAmountInput.value = usdAmount.value.toString()
}

const setUsdPercent = (percent) => {
  if (!availableBalance.value) return
  const amount = availableBalance.value * (percent / 100)
  usdAmount.value = parseFloat(amount.toFixed(2))
  usdAmountInput.value = usdAmount.value.toString()
}

const refreshData = async () => {
  try {
    console.log('[BuySell] Refreshing data...')
    
    const balance = await accountService.getRawBalance('paper')
    console.log('[BuySell] Balance received:', balance)
    
    const ticker = await marketDataService.getTicker(selectedAsset.value)
    console.log('[BuySell] Ticker received:', ticker)
    
    availableBalance.value = balance.USD || balance.USDT || 0
    currentPrice.value = ticker.last || 0
  } catch (error) {
    console.error('[BuySell] Failed to refresh data:', error)
    availableBalance.value = 0
    currentPrice.value = 0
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
    const orderPair = selectedAsset.value
    const volume = parseFloat(estimatedVolume.value)
    const price = orderType.value === 'limit' ? limitPrice.value : null
    
    let result
    if (side === 'buy') {
      result = await tradingService.buy(orderPair, volume, orderType.value, price)
      showToast('Order Executed', `${orderType.value.toUpperCase()} buy: ${volume.toFixed(8)} ${getAssetSymbol()} for $${formatNumber(usdAmount.value)}`, 'success')
    } else {
      result = await tradingService.sell(orderPair, volume, orderType.value, price)
      showToast('Order Executed', `${orderType.value.toUpperCase()} sell: ${volume.toFixed(8)} ${getAssetSymbol()} for $${formatNumber(usdAmount.value)}`, 'success')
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

watch(selectedAsset, async () => {
  await refreshData()
})

onMounted(async () => {
  await refreshData()
})
</script>