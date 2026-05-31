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
        placeholder="Fixed Ratio Rebalancer"
      >
      <p class="text-[10px] text-slate-500 mt-1.5">Custom name for your strategy</p>
    </div>

    <!-- Dynamic Asset Allocations -->
    <div>
      <label class="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider">
        Asset Allocations
      </label>
      <div class="space-y-2">
        <div v-for="(asset, idx) in assets" :key="idx" class="flex gap-2 items-center">
          <select 
            v-model="asset.name"
            class="w-28 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors cursor-pointer"
          >
            <option value="">Select asset...</option>
            <option v-for="a in availableAssets" :key="a" :value="a">{{ a }}</option>
          </select>
          <div class="flex-1 relative">
            <input 
              type="number"
              v-model="asset.percent"
              class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
              step="5"
              min="0"
              max="100"
            >
            <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">%</span>
          </div>
          <button 
            v-if="assets.length > 1"
            @click="removeAsset(idx)"
            class="cursor-pointer px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition-colors"
            title="Remove asset"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
        <button 
          v-if="assets.length < 4"
          @click="addAsset"
          class="cursor-pointer text-xs text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
        >
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Asset
        </button>
      </div>
      
      <!-- Percentage Summary -->
      <div class="mt-2 flex flex-col gap-1">
        <div class="flex justify-between items-center text-[10px] font-mono">
          <span class="text-slate-500">Allocated to assets: <span class="text-cyan-400">{{ totalPercent }}%</span></span>
          <span class="text-slate-500">USD Reserve: <span class="text-cyan-400">{{ usdPercent }}%</span></span>
        </div>
        <div v-if="totalPercent > 100" class="text-[10px] text-rose-400">
          ⚠️ Total allocation exceeds 100% (currently {{ totalPercent }}%)
        </div>
        <div v-else-if="usdPercent < 1" class="text-[10px] text-amber-400">
          ⚠️ USD reserve is very low ({{ usdPercent }}%). Consider reducing asset allocations.
        </div>
        <div v-else class="text-[10px] text-emerald-400">
          ✓ {{ assets.length }} assets + {{ usdPercent }}% USD reserve
        </div>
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
      <span v-else>Generate Fixed Ratio Strategy</span>
    </button>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { llmService } from '../../services/llm.service'
import { useToast } from '../../composables/useToast'
import { tradingService } from '../../services/trading.service'
import ScheduleSelector from '../../components/ScheduleSelector.vue'
import ThresholdInput from '../../components/ThresholdInput.vue'

const emit = defineEmits(['strategy-generated'])
const { show: showToast } = useToast()

// Default values
const strategyName = ref('Fixed Ratio Rebalancer')
const assets = ref([
  { name: 'BTC', percent: 30 },
  { name: 'ETH', percent: 25 },
  { name: 'SOL', percent: 20 }
])
const schedule = ref('every_15_minutes')
const threshold = ref(5)
const availableAssets = ref(['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOT', 'LINK', 'MATIC'])
const isGenerating = ref(false)
const lastStrategy = ref(null)

onMounted(async () => {
  const assetsList = await tradingService.getAssets()
  if (assetsList && assetsList.length > 0) {
    availableAssets.value = assetsList
  }
})

const totalPercent = computed(() => {
  return assets.value.reduce((sum, a) => sum + (a.percent || 0), 0)
})

const usdPercent = computed(() => 100 - totalPercent.value)

const isValid = computed(() => {
  const allHaveNames = assets.value.every(a => a.name && a.name.trim())
  const totalNotOver = totalPercent.value <= 100
  return allHaveNames && totalNotOver
})

const addAsset = () => {
  assets.value.push({ name: '', percent: 0 })
}

const removeAsset = (index) => {
  assets.value.splice(index, 1)
}

const generate = async () => {
  if (!isValid.value) {
    if (totalPercent.value > 100) {
      showToast('Invalid', 'Total allocation cannot exceed 100%', 'error')
    } else {
      showToast('Invalid', 'Please fill in all asset names', 'error')
    }
    return
  }

  isGenerating.value = true
  
  const finalName = strategyName.value.trim() || 'Fixed Ratio Rebalancer'
  
  let allocationDesc = ''
  const validAssets = assets.value.filter(a => a.name && a.name.trim())
  
  for (const asset of validAssets) {
    allocationDesc += `- ${asset.name}: ${asset.percent}% of portfolio\n`
  }
  allocationDesc += `- USD (reserve): ${usdPercent.value}% of portfolio\n`
  
  const assetList = validAssets.map(a => a.name).join(', ')
  
  // Build the sequential buy steps instruction
  let sequentialBuys = ''
  for (let i = 0; i < validAssets.length; i++) {
    const asset = validAssets[i].name.toLowerCase()
    if (i === 0) {
      sequentialBuys += `   - Buy ${validAssets[i].name}: check if USD balance >= needed_${asset}, then buy\n`
      sequentialBuys += `   - After buying ${validAssets[i].name}, get fresh USD balance (usd_after_${asset})\n`
    } else {
      const prevAsset = validAssets[i-1].name.toLowerCase()
      sequentialBuys += `   - Buy ${validAssets[i].name}: check if usd_after_${prevAsset} >= needed_${asset}, then buy\n`
      if (i < validAssets.length - 1) {
        sequentialBuys += `   - After buying ${validAssets[i].name}, get fresh USD balance (usd_after_${asset})\n`
      }
    }
  }
  
  const prompt = `Create a trading strategy JSON for Fixed Ratio Portfolio Rebalancing.

STRATEGY NAME: ${finalName}

MANAGED ASSETS: ${assetList} (these will be rebalanced to targets)
USD: Reserve currency (${usdPercent.value}% target)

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
5. USD target = total_portfolio * (${usdPercent.value} / 100)
6. Use "amount": "all" for sells of managed assets only
7. Use "amount_usd": "$variable" for buys of managed assets only
8. NEVER sell or buy unmanaged assets
9. NEVER use "-$variable" in conditions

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