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
        placeholder="Stop Loss Strategy"
      >
    </div>

    <!-- Asset Selection -->
    <AssetSelector 
      v-model="assets"
      label="Asset to Protect"
      description="The cryptocurrency you want to protect with a stop loss"
      :min-assets="1"
      :max-assets="1"
    />

    <!-- Stop Price -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Stop Price
      </label>
      <div class="relative">
        <input 
          type="number"
          v-model="stopPrice"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
          step="100"
          min="0"
        >
        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">USD</span>
      </div>
      <p class="text-[10px] text-slate-500 mt-1.5">
        Sell all {{ assetName }} if price drops to or below this level
      </p>
    </div>

    <!-- Current Price Info (optional - shows estimated) -->
    <div class="p-3 bg-slate-800/30 rounded-lg border border-slate-700">
      <div class="text-[10px] font-mono text-slate-400 mb-1">Stop Loss Configuration:</div>
      <div class="text-xs text-white">
        Asset: {{ assetName || 'BTC' }}<br>
        Stop Price: ${{ formatNumber(stopPrice) }}<br>
        Action: SELL ALL when price ≤ ${{ formatNumber(stopPrice) }}
      </div>
      <div class="text-[10px] text-slate-400 mt-1">
        This strategy will monitor price every {{ scheduleLabel }} and sell immediately when triggered.
      </div>
    </div>

    <!-- Schedule -->
    <ScheduleSelector v-model="schedule" />

    <!-- Warning Section -->
    <div class="p-3 bg-amber-500/10 rounded-lg border border-amber-500/30">
      <div class="flex items-start gap-2">
        <div v-html="shieldSvg" class="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0"></div>
        <div>
          <div class="text-[10px] font-mono text-amber-400 font-semibold">Important</div>
          <div class="text-[10px] text-slate-400 mt-1">
            This strategy uses MARKET SELL orders. When triggered, it will sell ALL of your {{ assetName }} balance at the current market price.
            Slippage may apply in volatile markets.
          </div>
        </div>
      </div>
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
      <span v-else>Generate Stop Loss</span>
    </button>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { llmService } from '../../services/llm.service'
import { useToast } from '../../composables/useToast'
import AssetSelector from '../../components/AssetSelector.vue'
import ScheduleSelector from '../../components/ScheduleSelector.vue'
import { checkedSvg, shieldSvg } from '../../assets/icons'

const emit = defineEmits(['strategy-generated'])
const { show: showToast } = useToast()

// Default values
const strategyName = ref('Stop Loss Strategy')
const assets = ref(['BTC'])
const stopPrice = ref(60000)
const schedule = ref('every_1_minute')
const isGenerating = ref(false)
const lastStrategy = ref(null)

const assetName = computed(() => assets.value[0] || 'BTC')

const scheduleLabel = computed(() => {
  const labels = {
    'every_1_minute': 'every minute',
    'every_5_minutes': 'every 5 minutes',
    'every_10_minutes': 'every 10 minutes',
    'every_30_minutes': 'every 30 minutes',
    'every_1_hour': 'every hour',
    'every_1_day': 'every day',
    'every_1_week': 'every week'
  }
  return labels[schedule.value] || schedule.value
})

const formatNumber = (num) => {
  if (num === undefined || num === null) return '0'
  return num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

const isValid = computed(() => {
  return assets.value[0] && assets.value[0].trim() && stopPrice.value > 0
})

const generate = async () => {
  const finalName = strategyName.value.trim() || 'Stop Loss Strategy'
  const asset = assets.value[0]
  
  if (!asset) {
    showToast('Invalid', 'Please select an asset', 'error')
    return
  }
  
  if (stopPrice.value <= 0) {
    showToast('Invalid', 'Stop price must be greater than 0', 'error')
    return
  }

  isGenerating.value = true

  const prompt = `Create a trading strategy JSON for a Stop Loss.

STRATEGY NAME: ${finalName}

ASSET TO PROTECT: ${asset}USD
STOP PRICE: $${stopPrice.value} USD
SCHEDULE: ${schedule.value}

CRITICAL LOGIC:
- Check current price of ${asset} every ${schedule.value}
- If current price <= stop price AND you have ${asset} balance > 0:
  * Execute MARKET SELL of ALL ${asset} (use "amount": "all")

CRITICAL SYNTAX RULES:
- Use "amount": "all" for the sell operation
- Use "amount_usd" for buys (not needed here)
- For conditions, use: {"left": "current_price", "op": "<=", "right": ${stopPrice.value}}
- "right" value is a number, not a string

STEP SEQUENCE:
1. Get current price: {"type": "price", "pair": "${asset}USD", "save_as": "current_price"}
2. Get ${asset} balance: {"type": "balance", "asset": "${asset}", "save_as": "asset_balance"}
3. Check if price <= stop price AND balance > 0:
   {"type": "if", "condition": {"type": "and", "conditions": [{"left": "current_price", "op": "<=", "right": ${stopPrice.value}}, {"left": "asset_balance", "op": ">", "right": 0}]}, "save_output_as": "should_sell"}
4. Execute sell: {"type": "sell", "pair": "${asset}USD", "amount": "all", "condition": "should_sell", "save_output_as": "sell_result"}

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