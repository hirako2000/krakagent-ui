<template>
  <div class="space-y-5">
    <!-- Strategy Name -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Strategy Name
      </label>
      <input 
        type="text"
        v-model="strategyName"
        class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
        placeholder="Moving Average DCA"
      >
    </div>

    <!-- Asset Selection -->
    <AssetSelector 
      v-model="assets"
      label="Asset"
      description="The cryptocurrency to trade"
      :min-assets="1"
      :max-assets="1"
    />

    <!-- Base Amount -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Base Amount
      </label>
      <div class="relative">
        <input 
          type="number"
          v-model="baseAmount"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
          step="50"
          min="10"
        >
        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">USD</span>
      </div>
    </div>

    <!-- Action Type (Buy/Sell) -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Strategy Type
      </label>
      <div class="flex gap-2">
        <button 
          @click="actionType = 'buy'"
          :class="actionType === 'buy' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500' : 'bg-slate-900 text-slate-400 border-slate-700'"
          class="flex-1 px-3 py-2 rounded-lg cursor-pointer border text-sm font-mono transition-all"
        >
          Buy when Price Below MA
        </button>
        <button 
          @click="actionType = 'sell'"
          :class="actionType === 'sell' ? 'bg-rose-500/20 text-rose-400 border-rose-500' : 'bg-slate-900 text-slate-400 border-slate-700'"
          class="flex-1 px-3 py-2 rounded-lg cursor-pointer border text-sm font-mono transition-all"
        >
          Sell when Price Above MA
        </button>
      </div>
    </div>

    <!-- Candle Interval -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Candle Interval
      </label>
      <select 
        v-model="candleInterval"
        class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors cursor-pointer"
      >
        <option value="1m">1 minute (finest detail)</option>
        <option value="5m">5 minutes</option>
        <option value="15m">15 minutes</option>
        <option value="1h">1 hour</option>
        <option value="4h">4 hours</option>
        <option value="1d">1 day (smoothest)</option>
      </select>
      <p class="text-[10px] text-slate-500 mt-1.5">The time period each candle represents</p>
    </div>

    <!-- Lookback Period -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Lookback Period
      </label>
      <select 
        v-model="lookback"
        class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors cursor-pointer"
      >
        <option value="5m">5 minutes</option>
        <option value="10m">10 minutes</option>
        <option value="30m">30 minutes</option>
        <option value="1h">1 hour</option>
        <option value="4h">4 hours</option>
        <option value="12h">12 hours</option>
        <option value="1d">1 day</option>
        <option value="7d">7 days</option>
        <option value="30d">30 days</option>
        <option value="90d">90 days</option>
        <option value="1y">1 year</option>
      </select>
      <p class="text-[10px] text-slate-500 mt-1.5">How far back to look for the moving average</p>
    </div>

    <!-- Moving Average Info -->
    <div class="p-3 bg-slate-800/30 rounded-lg border border-slate-700">
      <div class="text-[10px] font-mono text-slate-400 mb-1">📊 Moving Average Calculation:</div>
      <div class="text-xs text-white">
        {{ actualPeriods }} candles × {{ candleInterval }} = {{ timeRangeDisplay }}
      </div>
      <div v-if="isValid" class="text-[10px] text-emerald-400 mt-1">
        ✓ {{ actualPeriods }} periods within API limit (max 720)
      </div>
      <div v-else class="text-[10px] text-rose-400 mt-1">
        ⚠️ Would require {{ actualPeriods }} candles, but API limit is 720. Reduce lookback or use larger intervals.
      </div>
    </div>

    <!-- Strategy Explanation -->
    <div class="p-3 rounded-lg border" :class="actionType === 'buy' ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-rose-500/10 border-rose-500/30'">
      <div class="flex items-start gap-2">
        <div v-html="infoSvg" class="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0"></div>
        <div>
          <div class="text-[10px] font-mono text-cyan-400 font-semibold">How this strategy works:</div>
          <div class="text-[11px] text-slate-300 mt-1">
            When price is 
            <strong class="text-cyan-400">{{ actionType === 'buy' ? 'BELOW' : 'ABOVE' }}</strong> 
            the {{ timeRangeDisplay }} moving average, 
            <strong :class="actionType === 'buy' ? 'text-emerald-400' : 'text-rose-400'">
              {{ actionType === 'buy' ? 'BUY' : 'SELL' }}
            </strong> 
            <strong class="text-cyan-400"> ${{ baseAmount }} {{ actionType === 'buy' ? 'worth of' : 'amount of' }}</strong> 
            {{ assets[0] || 'asset' }}.
          </div>
          <div class="text-[10px] text-slate-400 mt-1">
            {{ actionType === 'buy' ? 'Value-buying strategy - accumulate when prices are relatively low.' : 'Profit-taking strategy - sell when prices are relatively high.' }}
            {{ actionType === 'sell' ? ' Only executes if you have sufficient balance.' : '' }}
          </div>
        </div>
      </div>
    </div>

    <!-- Schedule -->
    <ScheduleSelector v-model="schedule" />

    <!-- USD Reserve (only for buys) -->
    <div v-if="actionType === 'buy'">
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Minimum USD Reserve
      </label>
      <div class="relative">
        <input 
          type="number"
          v-model="minUsdReserve"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
          step="50"
          min="0"
        >
        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">USD</span>
      </div>
      <p class="text-[10px] text-slate-500 mt-1.5">Only buy if USD balance stays above this amount after purchase</p>
    </div>

    <!-- Preview -->
    <div v-if="lastStrategy" class="mt-4 p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/30">
      <div class="flex items-center justify-between mb-2">
        <div class="flex items-center gap-1.5">
          <div v-html="checkedSvg" class="w-3.5 h-3.5 text-emerald-400"></div>
          <span class="text-[10px] font-mono text-emerald-400">Strategy Generated</span>
        </div>
        <button @click="lastStrategy = null" class="cursor-pointer text-[10px] text-slate-500 hover:text-slate-300 transition-colors">Clear</button>
      </div>
      <div class="text-sm text-white font-medium">{{ lastStrategy.name }}</div>
      <div class="text-[10px] text-slate-400 mt-1 line-clamp-2">{{ lastStrategy.description }}</div>
    </div>

    <!-- Generate Button -->
    <button 
      @click="generate"
      :disabled="isGenerating || !isValid"
      class="cursor-pointer w-full bg-cyan-500 hover:bg-cyan-600 text-white font-mono font-semibold py-2 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider"
    >
      <span v-if="isGenerating" class="flex items-center justify-center gap-2">
        <svg class="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        Generating Strategy...
      </span>
      <span v-else>Generate Moving Average Strategy</span>
    </button>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { llmService } from '../../services/llm.service'
import { useToast } from '../../composables/useToast'
import AssetSelector from '../../components/AssetSelector.vue'
import ScheduleSelector from '../../components/ScheduleSelector.vue'
import { checkedSvg, infoSvg } from '../../assets/icons'

const emit = defineEmits(['strategy-generated'])
const { show: showToast } = useToast()

// Default values
const strategyName = ref('Moving Average DCA')
const assets = ref(['BTC'])
const baseAmount = ref(100)
const actionType = ref('buy') // 'buy' or 'sell' - buy = price below MA, sell = price above MA
const candleInterval = ref('5m')
const lookback = ref('1d')
const schedule = ref('every_1_hour')
const minUsdReserve = ref(200)
const isGenerating = ref(false)
const lastStrategy = ref(null)

// Convert lookback string to minutes
const lookbackToMinutes = (lookbackStr) => {
  const value = parseInt(lookbackStr)
  const unit = lookbackStr.replace(/[0-9]/g, '')
  switch (unit) {
    case 'm': return value
    case 'h': return value * 60
    case 'd': return value * 1440
    case 'y': return value * 525600
    default: return 60
  }
}

// Convert interval to minutes
const intervalToMinutes = (interval) => {
  switch (interval) {
    case '1m': return 1
    case '5m': return 5
    case '15m': return 15
    case '1h': return 60
    case '4h': return 240
    case '1d': return 1440
    default: return 60
  }
}

// Calculate actual number of periods (candles) that will be used
const actualPeriods = computed(() => {
  const lookbackMinutes = lookbackToMinutes(lookback.value)
  const intervalMinutes = intervalToMinutes(candleInterval.value)
  return Math.floor(lookbackMinutes / intervalMinutes)
})

// Display friendly time range
const timeRangeDisplay = computed(() => {
  const lookbackMinutes = lookbackToMinutes(lookback.value)
  if (lookbackMinutes < 60) return `${lookbackMinutes} minutes`
  if (lookbackMinutes < 1440) return `${lookbackMinutes / 60} hours`
  if (lookbackMinutes < 525600) return `${lookbackMinutes / 1440} days`
  return `${lookbackMinutes / 525600} years`
})

// Check if within API limit (max 720 candles)
const isValid = computed(() => {
  return actualPeriods.value >= 2 && actualPeriods.value <= 720
})

// Generate the since string for the API
const sinceStr = computed(() => {
  const lookbackMinutes = lookbackToMinutes(lookback.value)
  if (lookbackMinutes < 60) return `-${lookbackMinutes}m`
  if (lookbackMinutes < 1440) return `-${lookbackMinutes / 60}h`
  return `-${lookbackMinutes / 1440}d`
})

const generate = async () => {
  const finalName = strategyName.value.trim() || 'Moving Average DCA'
  const asset = assets.value[0]
  
  if (!asset) {
    showToast('Invalid', 'Please select an asset', 'error')
    return
  }
  
  if (baseAmount.value < 10) {
    showToast('Invalid', 'Base amount must be at least $10', 'error')
    return
  }

  if (!isValid.value) {
    showToast('Invalid', `Moving average would require ${actualPeriods.value} candles, but API limit is 720. Reduce lookback or use larger intervals.`, 'error')
    return
  }

  isGenerating.value = true
  
  // Determine condition based on action type
  // Buy = price below MA, Sell = price above MA
  const conditionOp = actionType.value === 'buy' ? '<' : '>'
  const conditionDesc = actionType.value === 'buy' ? 'below' : 'above'
  
  // Build the action step
  let actionStep = ''
  let balanceCheck = ''
  
  if (actionType.value === 'buy') {
    actionStep = `{"type": "buy", "pair": "${asset}USD", "amount_usd": ${baseAmount.value}, "condition": "should_act", "save_output_as": "order"}`
    balanceCheck = `
    {"type": "balance", "asset": "USD", "save_as": "usd_balance"}
    {"type": "compute", "source": "usd_balance", "modifier": {"op": "-", "value": ${baseAmount.value}}, "save_as": "remaining_after_act"}
    {"type": "if", "condition": {"left": "remaining_after_act", "op": ">=", "right": ${minUsdReserve.value}}, "save_output_as": "has_reserve"}`
  } else {
    actionStep = `{"type": "sell", "pair": "${asset}USD", "amount": ${baseAmount.value}, "condition": "should_act", "save_output_as": "order"}`
    balanceCheck = `
    {"type": "balance", "asset": "${asset}", "save_as": "asset_balance"}
    {"type": "if", "condition": {"left": "asset_balance", "op": ">=", "right": ${baseAmount.value}}, "save_output_as": "has_balance"}`
  }
  
  const prompt = `Create a trading strategy JSON for Moving Average based trading.

STRATEGY NAME: ${finalName}

ASSET: ${asset}USD
ACTION: ${actionType.value.toUpperCase()} $${baseAmount.value} ${actionType.value === 'buy' ? 'worth of' : 'amount of'} ${asset}
CONDITION: Trigger when price is ${conditionDesc} the ${actualPeriods.value}-period moving average (${candleInterval.value} candles, ${lookback.value} lookback)
SCHEDULE: ${schedule.value}

CRITICAL RULES:
1. Use "amount_usd" for buys, "amount" for sells
2. Use the AGGREGATE step to calculate moving average
3. Trigger when current price ${conditionDesc} moving average

STEP SEQUENCE:
1. Get candles: 
   {"type": "candles", "pair": "${asset}USD", "interval": "${candleInterval.value}", "since": "${sinceStr.value}", "save_as": "candles"}

2. Calculate moving average:
   {"type": "aggregate", "source": "candles", "path": ["all"], "field": "close", "agg": "avg", "save_as": "moving_average"}

3. Get current price:
   {"type": "price", "pair": "${asset}USD", "save_as": "current_price"}

4. Check condition:
   {"type": "if", "condition": {"left": "current_price", "op": "${conditionOp}", "right": "$moving_average"}, "save_output_as": "condition_met"}

5. Balance checks:${balanceCheck}

6. Combine conditions and execute:
   {"type": "if", "condition": {"type": "and", "conditions": ["condition_met", "${actionType.value === 'buy' ? 'has_reserve' : 'has_balance'}"]}, "save_output_as": "should_act"}
   ${actionStep}

Generate valid JSON only. No extra text.`

  try {
    const result = await llmService.generateStrategy(prompt)
    let strategy = result.strategy || result.strategy_generated_and_added?.strategy
    
    if (strategy) {
      strategy.name = finalName
      lastStrategy.value = strategy
      showToast('Success', `"${strategy.name}" has been created and activated`, 'success')
      emit('strategy-generated', strategy)
    } else {
      throw new Error('No strategy returned')
    }
  } catch (error) {
    console.error('Generation failed:', error)
    showToast('Failed', error.message || 'Failed to generate strategy', 'error')
  } finally {
    isGenerating.value = false
  }
}
</script>