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
        placeholder="Time-Based DCA"
      >
      <p class="text-[10px] text-slate-500 mt-1.5">Custom name for your strategy</p>
    </div>

    <!-- Asset Selection -->
    <AssetSelector 
      v-model="assets"
      label="Asset to Buy"
      description="The cryptocurrency you want to accumulate"
      :min-assets="1"
      :max-assets="1"
    />

    <!-- Investment Amount -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Investment per Purchase
      </label>
      <div class="relative">
        <input 
          type="number"
          v-model="investmentAmount"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
          step="10"
          min="10"
        >
        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">USD</span>
      </div>
      <p class="text-[10px] text-slate-500 mt-1.5">Amount to spend on each purchase</p>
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
      <p class="text-[10px] text-slate-500 mt-1.5">
        Only buy if USD balance stays above this amount after purchase
      </p>
      <div class="mt-2 text-[10px] font-mono text-slate-400">
        Example: If reserve is $100 and you have $500 USD, you can spend up to $400 on purchases
      </div>
    </div>

    <!-- Preview Section -->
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
      <span v-else>Generate DCA Strategy</span>
    </button>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { llmService } from '../../services/llm.service'
import { useToast } from '../../composables/useToast'
import AssetSelector from '../../components/AssetSelector.vue'
import ScheduleSelector from '../../components/ScheduleSelector.vue'
import { checkedSvg } from '../../assets/icons'

const emit = defineEmits(['strategy-generated'])
const { show: showToast } = useToast()

// Default values
const strategyName = ref('Time-Based DCA')
const assets = ref(['BTC'])
const investmentAmount = ref(100)
const schedule = ref('every_1_day')
const minUsdReserve = ref(100)
const isGenerating = ref(false)
const lastStrategy = ref(null)

const generate = async () => {
  const finalName = strategyName.value.trim() || 'Time-Based DCA'
  const asset = assets.value[0]
  
  if (!asset) {
    showToast('Invalid', 'Please select an asset to buy', 'error')
    return
  }
  
  if (investmentAmount.value < 10) {
    showToast('Invalid', 'Investment amount must be at least $10', 'error')
    return
  }
  
  if (minUsdReserve.value < 0) {
    showToast('Invalid', 'Minimum USD reserve cannot be negative', 'error')
    return
  }

  isGenerating.value = true
  
  const prompt = `Create a trading strategy JSON for Time-Based Dollar Cost Averaging (DCA).

STRATEGY NAME: ${finalName}

ASSET TO BUY: ${asset}USD
AMOUNT PER PURCHASE: $${investmentAmount.value} USD
SCHEDULE: ${schedule.value}
MINIMUM USD RESERVE: $${minUsdReserve.value}
ORDER TYPE: MARKET

CRITICAL RULES:
1. Use "amount_usd": ${investmentAmount.value} for the buy operation
2. This means "spend exactly $${investmentAmount.value} USD to buy ${asset}"
3. Always check USD balance before buying
4. Only buy if USD balance - ${investmentAmount.value} >= ${minUsdReserve.value}

STEP SEQUENCE:
1. Get current USD balance (save as "usd_balance")
2. Calculate remaining_after_buy = usd_balance - ${investmentAmount.value}
3. Check if remaining_after_buy >= ${minUsdReserve.value} (save as "has_sufficient_reserve")
4. If has_sufficient_reserve: execute market buy for $${investmentAmount.value} worth of ${asset}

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