<template>
  <div>
    <div class="flex justify-end items-center pb-4 border-b border-slate-800 gap-2 mb-4">
      <button @click="loadAllHistory" :disabled="isLoading"
        class="text-white text-xs cursor-pointer font-semibold py-1.5 px-3 rounded-lg transition-colors bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5">
        <svg v-if="!isLoading" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2"
          viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <div v-else class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
        <span>{{ isLoading ? 'Loading...' : 'Refresh' }}</span>
      </button>
    </div>

    <div ref="historyContainer" class="space-y-6 overflow-y-auto max-h-[450px] pr-2 text-xs font-sans min-h-[220px]">
      <!-- Loading state -->
      <div v-if="isLoading" class="text-center text-slate-500 py-8">
        <div class="inline-block w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-2"></div>
        <p class="text-sm">Loading execution history...</p>
      </div>

      <!-- Results -->
      <div v-else-if="groupedExecutions.length > 0">
        <div v-for="strategyGroup in groupedExecutions" :key="strategyGroup.strategy" class="mb-4">
          <!-- Strategy Header -->
          <div @click="toggleStrategy(strategyGroup.strategy)"
            class="flex items-center justify-between p-3 bg-slate-900 rounded-lg cursor-pointer hover:bg-slate-800 transition-colors">
            <div class="flex items-center gap-3">
              <svg class="w-4 h-4 text-slate-500 transition-transform cursor-pointer"
                :class="{ 'rotate-90': isStrategyExpanded(strategyGroup.strategy) }" fill="none" stroke="currentColor"
                stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              <div class="text-2xl">🤖</div>
              <div>
                <h3 class="text-lg font-bold" :class="getStrategyHeaderColor(strategyGroup)">
                  {{ strategyGroup.strategy }}
                </h3>
                <p class="text-[10px] text-slate-500">{{ strategyGroup.executions.length }} execution(s)</p>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <div class="text-xs">
                <span class="text-emerald-400">{{ strategyGroup.executions.filter(e => e.status === 'success').length }} successful</span>
                <span v-if="strategyGroup.executions.filter(e => e.status === 'error').length > 0" class="text-rose-400 ml-2">
                  {{ strategyGroup.executions.filter(e => e.status === 'error').length }} failed
                </span>
              </div>
            </div>
          </div>

          <!-- Executions -->
          <div v-if="isStrategyExpanded(strategyGroup.strategy)" class="ml-3 mt-3 space-y-3">
            <div v-for="execution in strategyGroup.executions" :key="execution.execution_id"
              class="border border-slate-800 rounded-lg overflow-hidden">
              <!-- Execution Header -->
              <div @click="toggleExecutionDetails(execution.execution_id)"
                class="flex items-center justify-between p-3 bg-slate-900 cursor-pointer hover:bg-slate-800 transition-colors">
                <div class="flex items-center gap-3">
                  <svg class="w-3 h-3 text-slate-500 transition-transform cursor-pointer"
                    :class="{ 'rotate-90': isExecutionExpanded(execution.execution_id) }" fill="none"
                    stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                  <div class="h-6 w-6 text-neutral-200" v-html="historySvg"></div>
                  <div>
                    <div class="font-mono font-semibold text-xs text-white">
                      {{ formatDate(execution.start_time) }}
                    </div>
                    <div class="text-[10px] text-slate-500">
                      ID: {{ execution.execution_id.slice(0, 8) }}...
                    </div>
                  </div>
                </div>
                <div class="flex items-center gap-4">
                  <div v-if="execution.total_duration_ms" class="text-[10px] text-slate-400">
                    {{ execution.total_duration_ms }}ms
                  </div>
                  <div
                    :class="['text-[10px] px-2 py-0.5 rounded',
                      execution.status === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400']">
                    {{ execution.status.toUpperCase() }}
                  </div>
                </div>
              </div>

              <!-- Execution Steps - Now using AgentExecution component -->
              <div v-if="isExecutionExpanded(execution.execution_id)"
                class="p-3 space-y-2 bg-slate-950/50 border-t border-slate-800">
                <div class="text-[10px] text-slate-500 font-mono mb-2">Execution Steps:</div>
                <AgentExecution :steps="execution.events" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <div v-else-if="!isLoading && allHistoryExecutions.length === 0" class="text-center text-slate-500 py-8">
        <div class="text-4xl mb-2">🤖</div>
        <p class="text-sm">No execution history yet</p>
        <p class="text-[10px] mt-1">Run a strategy to see its executions here</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAgentLoop } from '../composables/useAgentLoop'
import AgentExecution from './AgentExecution.vue'
import { historySvg } from '@/assets/icons'

const {
  isLoadingHistory: composableIsLoading,
  fetchAllExecutionHistory
} = useAgentLoop()

const historyContainer = ref(null)
const allHistoryExecutions = ref([])
const expandedStrategies = ref(new Set())
const expandedExecutions = ref(new Set())
const localIsLoading = ref(false)

// Combined loading state
const isLoading = computed(() => localIsLoading.value || composableIsLoading.value)

const isExecutionExpanded = (executionId) => expandedExecutions.value.has(executionId)
const toggleExecutionDetails = (executionId) => {
  if (expandedExecutions.value.has(executionId)) {
    expandedExecutions.value.delete(executionId)
  } else {
    expandedExecutions.value.add(executionId)
  }
}

const groupedExecutions = computed(() => {
  const groups = new Map()

  allHistoryExecutions.value.forEach(execution => {
    const strategyName = execution.strategy_name || 'Unknown Strategy'
    if (!groups.has(strategyName)) {
      groups.set(strategyName, [])
    }
    groups.get(strategyName).push(execution)
  })

  return Array.from(groups.entries()).map(([strategy, executions]) => ({
    strategy,
    executions: [...executions].sort((a, b) => new Date(b.start_time) - new Date(a.start_time))
  }))
})

const toggleStrategy = (strategyName) => {
  if (expandedStrategies.value.has(strategyName)) {
    expandedStrategies.value.delete(strategyName)
  } else {
    expandedStrategies.value.add(strategyName)
  }
}

const isStrategyExpanded = (strategyName) => expandedStrategies.value.has(strategyName)

const loadAllHistory = async () => {
  console.log('[History] Loading history for all strategies - START')
  localIsLoading.value = true

  try {
    const executions = await fetchAllExecutionHistory(50)

    if (executions && executions.length > 0) {
      allHistoryExecutions.value = executions.map(exec => ({
        ...exec,
        events: exec.events
          ? exec.events
              .filter(e => e.type !== 'step_start')
              .sort((a, b) => (b.step_index || 0) - (a.step_index || 0))
          : []
      }))
      console.log('[History] Loaded', allHistoryExecutions.value.length, 'executions')
    } else {
      console.log('[History] No executions found')
    }
  } catch (error) {
    console.error('[History] Error loading history:', error)
  } finally {
    localIsLoading.value = false
  }
}

const formatDate = (isoString) => {
  if (!isoString) return 'N/A'
  return new Date(isoString).toLocaleString()
}

const getStrategyHeaderColor = (strategyGroup) => {
  // If the latest execution failed, show error color
  const latestExecution = strategyGroup.executions[0]
  if (latestExecution && latestExecution.status === 'error') {
    return 'text-rose-400'
  }
  // If all executions succeeded, show success color
  const allSuccess = strategyGroup.executions.every(e => e.status === 'success')
  if (allSuccess) {
    return 'text-emerald-400'
  }
  // Mixed or default
  return 'text-emerald-400'
}

onMounted(() => {
  loadAllHistory()
})

defineExpose({
  loadAllHistory
})
</script>