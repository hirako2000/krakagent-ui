<template>
  <div
    v-for="step in steps"
    :key="step.id"
    :class="['border-l-2 pl-4 py-2 transition-all duration-300', getBorderColor(step)]"
  >
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span :class="['font-mono font-semibold uppercase text-[10px]', getTextColor(step)]">
          {{ getTitle(step) }}
        </span>
        <span v-if="step.strategy" class="text-[9px] text-slate-600 font-mono bg-slate-900 px-1.5 py-0.5 rounded">
          {{ step.strategy }}
        </span>
      </div>
      <span class="text-[10px] text-slate-500 font-mono">{{ step.timestamp }}</span>
    </div>

    <div class="space-y-1">
      <div v-if="step.type === 'strategy_start'" class="text-emerald-400">
        ▶️ {{ step.description || 'No description' }}
        <div class="text-slate-500 text-[10px]">Schedule: {{ step.schedule }}</div>
      </div>

      <div v-else-if="step.type === 'step_complete'">
        <div class="inline-flex items-center gap-2 flex-wrap">
          <span v-if="step.outcome === 'skipped'" class="h-4 w-4 text-slate-500 mr-1">⏭️</span>
          <span v-else-if="step.status === 'success'" v-html="checkedSvg" class="h-4 w-4 text-green-300 mr-1"></span>
          <span v-else-if="step.status === 'error'" class="h-4 w-4 text-rose-400 mr-1">❌</span>
          <span :class="getStepTextColor(step)">
            {{ step.description || 'Step completed' }}
          </span>
          <span v-if="step.outcome === 'skipped'" class="text-[9px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-400 font-mono uppercase tracking-wider">
            SKIPPED
          </span>
          <span v-if="step.status === 'success' && step.duration_ms && step.outcome !== 'skipped'" class="text-slate-500 ml-2">({{ step.duration_ms }}ms)</span>
        </div>
        <div v-if="step.error" class="text-rose-400 text-[11px] mt-1">
          ⚠️ Error: {{ step.error }}
        </div>
      </div>

      <div v-else-if="step.type === 'strategy_complete'">
        <div class="text-emerald-400">🏁 Strategy completed successfully</div>
        <div v-if="step.total_duration_ms" class="text-slate-500 text-[10px]">Total duration: {{ step.total_duration_ms }}ms</div>
      </div>

      <div v-else class="text-slate-400">
        Unknown event type: {{ step.type }}
      </div>
    </div>

    <!-- Show details button - works for both rawData and direct event data -->
    <div class="mt-2">
      <button
        @click="toggleStepDetails(step)"
        class="text-[10px] text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1"
      >
        <svg v-if="!getShowDetails(step)" class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
        <svg v-else class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
        </svg>
        <span>{{ getShowDetails(step) ? 'Hide details' : 'Show details' }}</span>
      </button>

      <div v-if="getShowDetails(step)" class="mt-2">
        <pre class="text-[9px] bg-slate-900 p-2 rounded overflow-auto max-h-48 font-mono text-slate-400">{{ JSON.stringify(getRawData(step), null, 2) }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { checkedSvg } from '@/assets/icons'

const props = defineProps({
  steps: {
    type: Array,
    required: true
  }
})

// Local state for details visibility
const detailsVisible = ref(new Set())

const getShowDetails = (step) => {
  // Use step.showDetails if it exists (from live), otherwise use local state
  if (step.showDetails !== undefined) return step.showDetails
  return detailsVisible.value.has(step.id)
}

const toggleStepDetails = (step) => {
  if (step.showDetails !== undefined) {
    // Live step - toggle its property
    step.showDetails = !step.showDetails
  } else {
    // History step - use local state
    const id = step.id || `${step.type}-${step.step_index}-${step.timestamp}`
    if (detailsVisible.value.has(id)) {
      detailsVisible.value.delete(id)
    } else {
      detailsVisible.value.add(id)
    }
  }
}

const getRawData = (step) => {
  // Use rawData if available (live), otherwise use the step itself (history)
  return step.rawData || step
}

const getBorderColor = (step) => {
  if (step.outcome === 'skipped') return 'border-slate-600'
  if (step.status === 'error') return 'border-rose-500'
  if (step.type === 'strategy_start') return 'border-indigo-500'
  if (step.type === 'strategy_complete') return 'border-emerald-500'
  return 'border-slate-600'
}

const getTextColor = (step) => {
  if (step.outcome === 'skipped') return 'text-slate-500'
  if (step.status === 'error') return 'text-rose-400'
  if (step.type === 'strategy_start') return 'text-indigo-400'
  if (step.type === 'strategy_complete') return 'text-emerald-400'
  return 'text-slate-400'
}

const getStepTextColor = (step) => {
  if (step.outcome === 'skipped') return 'text-slate-500'
  if (step.status === 'error') return 'text-rose-400'
  return 'text-slate-300'
}

const getTitle = (step) => {
  if (step.type === 'strategy_start') return `STRATEGY START: ${step.strategy}`
  if (step.type === 'strategy_complete') return `COMPLETE: ${step.strategy}`
  if (step.step_index) return `STEP ${step.step_index}/${step.total_steps}`
  return 'AGENT EVENT'
}
</script>