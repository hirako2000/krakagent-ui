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
        placeholder="Grid Trading Strategy"
      >
    </div>

    <!-- Asset Selection -->
    <AssetSelector 
      v-model="assets"
      label="Trading Pair"
      :min-assets="1"
      :max-assets="1"
    />

    <!-- Order Size -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Order Size (USD)
      </label>
      <div class="relative">
        <input 
          type="number"
          v-model="orderSizeUsd"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
          step="50"
          min="10"
        >
        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">USD</span>
      </div>
      <p class="text-[10px] text-slate-500 mt-1.5">Amount to buy/sell at each grid level</p>
    </div>

    <!-- Grid Levels -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Grid Levels
      </label>
      <div class="space-y-2">
        <div v-for="(level, idx) in gridLevels" :key="idx" class="flex gap-2">
          <div class="flex-1 relative">
            <input 
              type="number"
              v-model="level.buyPrice"
              class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
              step="500"
              placeholder="Buy price"
            >
            <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">USD</span>
          </div>
          <div class="flex-1 relative">
            <input 
              type="number"
              v-model="level.sellPrice"
              class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
              step="500"
              placeholder="Sell price"
            >
            <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">USD</span>
          </div>
          <button 
            v-if="gridLevels.length > 1"
            @click="removeLevel(idx)"
            class="cursor-pointer px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition-colors"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
        <button 
          @click="addLevel"
          class="cursor-pointer text-xs text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
        >
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Grid Level
        </button>
      </div>
      <p class="text-[10px] text-slate-500 mt-1.5">
        Each level: Buy at lower price, sell at higher price
      </p>
    </div>

    <!-- Schedule -->
    <ScheduleSelector v-model="schedule" />

    <!-- Minimum USD Reserve -->
    <div>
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
      <p class="text-[10px] text-slate-500 mt-1.5">Minimum USD to keep in reserve (won't buy if would go below this)</p>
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
      :disabled="isGenerating"
      class="cursor-pointer w-full bg-cyan-500 hover:bg-cyan-600 text-white font-mono font-semibold py-2 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider"
    >
      <span v-if="isGenerating" class="flex items-center justify-center gap-2">
        <svg class="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        Generating Strategy...
      </span>
      <span v-else>Generate Grid Strategy</span>
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { llmService } from '../../services/llm.service'
import { useToast } from '../../composables/useToast'
import AssetSelector from '../../components/AssetSelector.vue'
import ScheduleSelector from '../../components/ScheduleSelector.vue'
import { checkedSvg } from '../../assets/icons'

const emit = defineEmits(['strategy-generated'])
const { show: showToast } = useToast()

const strategyName = ref('Grid Trading Strategy')
const assets = ref(['BTC'])
const orderSizeUsd = ref(100)
const gridLevels = ref([
  { buyPrice: 73000, sellPrice: 74000 },
  { buyPrice: 72000, sellPrice: 75000 },
  { buyPrice: 71000, sellPrice: 76000 }
])
const schedule = ref('every_1_minute')
const minUsdReserve = ref(200)
const isGenerating = ref(false)
const lastStrategy = ref(null)

const addLevel = () => {
  const lastLevel = gridLevels.value[gridLevels.value.length - 1]
  gridLevels.value.push({
    buyPrice: lastLevel.buyPrice - 1000,
    sellPrice: lastLevel.sellPrice + 1000
  })
}

const removeLevel = (index) => {
  gridLevels.value.splice(index, 1)
}

const generate = async () => {
  const finalName = strategyName.value.trim() || 'Grid Trading Strategy'
  const asset = assets.value[0]
  
  if (!asset) {
    showToast('Invalid', 'Please select an asset', 'error')
    return
  }
  
  if (orderSizeUsd.value < 10) {
    showToast('Invalid', 'Order size must be at least $10', 'error')
    return
  }

  isGenerating.value = true

  // Build steps for each grid level
  let sellSteps = ''
  let buySteps = ''
  
  for (let i = 0; i < gridLevels.value.length; i++) {
    const level = gridLevels.value[i]
    const buyPriceVal = level.buyPrice
    const sellPriceVal = level.sellPrice
    const volVal = (orderSizeUsd.value / buyPriceVal).toFixed(8)
    const requiredUsdVal = orderSizeUsd.value + minUsdReserve.value
    
    // SELL side: Use NUMBER for price comparison (matches how orders returns price)
    sellSteps += `
    // Level ${i+1}: Limit Sell at $${sellPriceVal}
    {"type": "filter", "source": "open_orders", "path": [], "condition": {"field": "price", "op": "==", "value": ${sellPriceVal}}, "save_as": "existing_sell_${i}"},
    {"type": "is_empty", "source": "existing_sell_${i}", "save_as": "no_existing_sell_${i}"},
    {"type": "if", "condition": {"type": "and", "conditions": ["no_existing_sell_${i}", {"left": "asset_balance", "op": ">=", "right": ${volVal}}]}, "save_output_as": "should_place_sell_${i}"},
    {"type": "limit_sell", "pair": "${asset}USD", "amount": ${volVal}, "price": "${sellPriceVal}", "condition": "should_place_sell_${i}", "save_output_as": "sell_order_${i}_placed"},
    `
    
    // BUY side: Also use NUMBER for price comparison
    buySteps += `
    // Level ${i+1}: Market Buy at $${buyPriceVal}
    {"type": "filter", "source": "open_orders", "path": [], "condition": {"field": "price", "op": "==", "value": ${sellPriceVal}}, "save_as": "corresponding_sell_${i}"},
    {"type": "is_empty", "source": "corresponding_sell_${i}", "save_as": "no_corresponding_sell_${i}"},
    {"type": "if", "condition": {"type": "and", "conditions": [{"left": "current_price", "op": "<=", "right": ${buyPriceVal}}, "no_corresponding_sell_${i}"]}, "save_output_as": "should_buy_${i}"},
    {"type": "if", "condition": {"type": "and", "conditions": ["should_buy_${i}", {"left": "usd_balance", "op": ">=", "right": ${requiredUsdVal}}]}, "save_output_as": "can_buy_${i}"},
    {"type": "buy", "pair": "${asset}USD", "amount_usd": ${orderSizeUsd.value}, "condition": "can_buy_${i}", "save_output_as": "buy_result_${i}"},
    {"type": "limit_sell", "pair": "${asset}USD", "amount": ${volVal}, "price": "${sellPriceVal}", "condition": "can_buy_${i}", "save_output_as": "sell_after_buy_${i}"},
    `
  }
  
  const prompt = `Create a trading strategy JSON for Grid Trading.

STRATEGY NAME: ${finalName}

ASSET: ${asset}USD
ORDER SIZE: $${orderSizeUsd.value} USD per trade
GRID LEVELS:
${gridLevels.value.map((l, idx) => `  Level ${idx+1}: Buy at $${l.buyPrice}, Sell at $${l.sellPrice}`).join('\n')}

SCHEDULE: ${schedule.value}
MINIMUM USD RESERVE: $${minUsdReserve.value} USD

CRITICAL LOGIC - FOLLOW EXACTLY:

SELL SIDE (handles existing positions and grid profits):
- For each grid level, if there is NO existing limit sell order at sell_price AND asset_balance >= required volume:
  * Place a LIMIT SELL order at sell_price
- This ensures you always have take-profit orders for your BTC holdings

BUY SIDE (only triggers when price is right):
- For each grid level, if current_price <= buy_price AND there is NO limit sell order at the corresponding sell_price:
  * This means you don't already have a position at this level
  * Execute a MARKET BUY of $${orderSizeUsd.value} USD worth of ${asset}
  * Then place a LIMIT SELL order at sell_price (this will be caught by the sell side in future runs)

CRITICAL SYNTAX RULES:
- For limit_sell and limit_buy, "price" MUST be a string: "price": "74000"
- For filter condition "value" MUST be a string: "value": "74000"
- For simple conditions, use: {"left": "current_price", "op": "<=", "right": 73000}
- For combined conditions, use: {"type": "and", "conditions": [condition1, condition2]}

STEP SEQUENCE:
1. {"type": "price", "pair": "${asset}USD", "save_as": "current_price"}
2. {"type": "balance", "asset": "USD", "save_as": "usd_balance"}
3. {"type": "balance", "asset": "${asset}", "save_as": "asset_balance"}
4. {"type": "orders", "save_as": "open_orders"}

SELL SIDE STEPS (always ensure take-profit orders exist):
${sellSteps}

BUY SIDE STEPS (only when price drops to buy levels):
${buySteps}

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