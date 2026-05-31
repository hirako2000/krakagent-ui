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
        placeholder="Equal Weight Rebalancer"
      >
      <p class="text-[10px] text-slate-500 mt-1.5">Custom name for your strategy</p>
    </div>

    <AssetSelector 
      v-model="assets"
      label="Assets to Rebalance"
      description="These assets will be equally weighted"
      :min-assets="1"
      :max-assets="5"
    />

    <!-- USD Reserve Target -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        USD Reserve Target
      </label>
      <div class="relative">
        <input 
          type="number"
          v-model="usdReserve"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
          step="5"
          min="0"
          max="90"
        >
        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">%</span>
      </div>
      <p class="text-[10px] text-slate-500 mt-1.5">
        Percentage of portfolio to keep in USD. Remaining {{ 100 - usdReserve }}% is split equally among assets.
      </p>
      <div class="mt-2 text-[10px] font-mono text-slate-400">
        Resulting allocation: 
        <span class="text-cyan-400">{{ usdReserve }}% USD</span> + 
        <span class="text-emerald-400">{{ equalSharePercent }}% each asset</span>
      </div>
    </div>

    <ScheduleSelector v-model="schedule" />

    <ThresholdInput 
      v-model="threshold"
      label="Rebalance Threshold"
      description="Only rebalance when deviation exceeds this amount"
      :min="1"
      :max="100"
    />

    <!-- Preview Section -->
    <div v-if="lastStrategy" class="mt-4 p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/30">
      <div class="flex items-center justify-between mb-2">
        <div class="flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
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
      <span v-else>Generate Equal Weight Strategy</span>
    </button>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { llmService } from '../../services/llm.service'
import { useToast } from '../../composables/useToast'
import AssetSelector from '../../components/AssetSelector.vue'
import ScheduleSelector from '../../components/ScheduleSelector.vue'
import ThresholdInput from '../../components/ThresholdInput.vue'

const emit = defineEmits(['strategy-generated'])
const { show: showToast } = useToast()

// Default values
const strategyName = ref('Equal Weight Rebalancer')
const assets = ref(['BTC', 'ETH'])
const usdReserve = ref(25)
const schedule = ref('every_15_minutes')
const threshold = ref(5)
const isGenerating = ref(false)
const lastStrategy = ref(null)

const validAssets = computed(() => assets.value.filter(a => a && a.trim()))
const equalSharePercent = computed(() => {
  const assetCount = validAssets.value.length
  if (assetCount === 0) return 0
  return ((100 - usdReserve.value) / assetCount).toFixed(2)
})

const generate = async () => {
  isGenerating.value = true
  
  const finalName = strategyName.value.trim() || 'Equal Weight Rebalancer'
  const assetList = validAssets.value.join(', ')
  const assetCount = validAssets.value.length
  const targetPerAsset = ((100 - usdReserve.value) / assetCount).toFixed(2)
  
  // Build allocation description
  let allocationDesc = `- USD (reserve): ${usdReserve.value}% of portfolio\n`
  for (const asset of validAssets.value) {
    allocationDesc += `- ${asset}: ${targetPerAsset}% of portfolio\n`
  }
  
  // Build the sequential buy steps instruction
  let sequentialBuys = ''
  for (let i = 0; i < validAssets.value.length; i++) {
    const asset = validAssets.value[i].toLowerCase()
    if (i === 0) {
      sequentialBuys += `   - Buy ${validAssets.value[i]}: check if USD balance >= needed_${asset}, then buy\n`
      sequentialBuys += `   - After buying ${validAssets.value[i]}, get fresh USD balance (usd_after_${asset})\n`
    } else {
      const prevAsset = validAssets.value[i-1].toLowerCase()
      sequentialBuys += `   - Buy ${validAssets.value[i]}: check if usd_after_${prevAsset} >= needed_${asset}, then buy\n`
      if (i < validAssets.value.length - 1) {
        sequentialBuys += `   - After buying ${validAssets.value[i]}, get fresh USD balance (usd_after_${asset})\n`
      }
    }
  }
  
  const prompt = `Create a trading strategy JSON for Equal Weight Portfolio Rebalancing.

STRATEGY NAME: ${finalName}

MANAGED ASSETS: ${assetList} (these will be rebalanced to targets)
USD: Reserve currency (${usdReserve.value}% target)

PORTFOLIO ALLOCATION FOR MANAGED ASSETS:
${allocationDesc}

REBALANCE SCHEDULE: ${schedule.value}
DEVIATION THRESHOLD: $${threshold.value} USD

CRITICAL RULES - FOLLOW EXACTLY:
1. ONLY rebalance the managed assets (${assetList})
2. If other assets exist in the wallet (not in managed list), IGNORE them - do not sell them
3. When calculating total portfolio value for targets, include ALL assets (managed + USD + any other assets)
   - First get balances for ALL assets (use "assets" command or get all known balances)
   - Sum their USD values to get total_portfolio
4. Target for each managed asset = total_portfolio * (target_percentage / 100)
5. Use "amount": "all" for sells of managed assets only
6. Use "amount_usd": "$variable" for buys of managed assets only
7. NEVER sell or buy unmanaged assets

STEP SEQUENCE:
1. Get prices for ALL assets that have non-zero balance (to calculate total portfolio)
2. Get balances for ALL assets
3. Calculate total_portfolio = sum(value of ALL assets with non-zero balance)
4. For each managed asset, target = total_portfolio * (target_percentage / 100)
5. For each managed asset, calculate difference = current_value - target

SELL LOGIC (execute all sells first, managed assets only):
6. For any managed asset where difference > ${threshold.value}: SELL ALL of it

7. After all sells, get fresh USD balance as "usd_available"

BUY LOGIC (sequential with balance refreshes, managed assets only):
8. For each managed asset where difference < -${threshold.value}, calculate needed = target - current_value
9. Execute buys SEQUENTIALLY with balance checks:
${sequentialBuys}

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