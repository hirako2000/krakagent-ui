<template>
  <div>
    <div class="flex justify-end items-center pb-4 border-b border-slate-800 gap-2 mb-4">
      <button 
        @click="loadAllHistory" 
        :disabled="isLoadingHistory"
        class="text-white text-xs cursor-pointer font-semibold py-1.5 px-3 rounded-lg transition-colors bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
      >
        <svg v-if="!isLoadingHistory" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <div v-else class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
        <span>{{ isLoadingHistory ? 'Loading...' : 'Refresh' }}</span>
      </button>
    </div>

    <div ref="historyContainer" class="space-y-6 overflow-y-auto max-h-[450px] pr-2 text-xs font-sans min-h-[220px]">
      <div v-if="groupedExecutions.length > 0">
        <div v-for="strategyGroup in groupedExecutions" :key="strategyGroup.strategy" class="mb-4">
          <!-- Strategy Header -->
          <div 
            @click="toggleStrategy(strategyGroup.strategy)"
            class="flex items-center justify-between p-3 bg-slate-900 rounded-lg cursor-pointer hover:bg-slate-800 transition-colors"
          >
            <div class="flex items-center gap-3">
              <svg class="w-4 h-4 text-slate-500 transition-transform cursor-pointer" :class="{ 'rotate-90': isStrategyExpanded(strategyGroup.strategy) }" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              <div class="text-2xl">🤖</div>
              <div>
                <h3 class="text-lg font-bold text-emerald-400">{{ strategyGroup.strategy }}</h3>
                <p class="text-[10px] text-slate-500">{{ strategyGroup.executions.length }} execution(s)</p>
              </div>
            </div>
            <div class="text-xs text-slate-400">
              {{ strategyGroup.executions.filter(e => e.status === 'success').length }} successful
            </div>
          </div>
          
          <!-- Executions -->
          <div v-if="isStrategyExpanded(strategyGroup.strategy)" class="ml-6 mt-3 space-y-3">
            <div v-for="execution in strategyGroup.executions" :key="execution.execution_id" class="border border-slate-800 rounded-lg overflow-hidden">
              <!-- Execution Header -->
              <div 
                @click="toggleExecutionDetails(execution.execution_id)"
                class="flex items-center justify-between p-3 bg-slate-900 cursor-pointer hover:bg-slate-800 transition-colors"
              >
                <div class="flex items-center gap-3">
                  <svg class="w-3 h-3 text-slate-500 transition-transform cursor-pointer" :class="{ 'rotate-90': isExecutionExpanded(execution.execution_id) }" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                  <div class="text-lg">📋</div>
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
                  <div :class="['text-[10px] px-2 py-0.5 rounded', 
                        execution.status === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400']">
                    {{ execution.status.toUpperCase() }}
                  </div>
                </div>
              </div>
              
              <!-- Execution Steps -->
              <div v-if="isExecutionExpanded(execution.execution_id)" class="p-3 space-y-2 bg-slate-950/50 border-t border-slate-800">
                <div class="text-[10px] text-slate-500 font-mono mb-2">Execution Steps:</div>
                
                <div 
                  v-for="(event, idx) in execution.events" 
                  :key="`${execution.execution_id}-${idx}`"
                  class="pl-3 border-l-2 py-1 ml-2" 
                  :class="event.status === 'error' ? 'border-rose-500' : 'border-slate-700'"
                >
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2">
                      <span class="font-mono text-[10px]" :class="getEventTitleColor(event)">
                        {{ getEventTitle(event) }}
                      </span>
                      <span v-if="event.duration_ms" class="text-[9px] text-slate-500">
                        {{ event.duration_ms }}ms
                      </span>
                    </div>
                    <span class="text-[9px] text-slate-500">{{ formatTime(event.timestamp) }}</span>
                  </div>
                  
                  <div class="text-slate-300 text-[11px] mt-0.5 ml-4">
                    {{ event.description || 'No description' }}
                  </div>
                  
                  <div v-if="event.error" class="text-rose-400 text-[10px] mt-1 ml-4">
                    ⚠️ {{ event.error }}
                  </div>
                  
                  <div class="mt-1 ml-4">
                    <button 
                      @click.stop="toggleEventRawData(execution.execution_id, idx)"
                      class="text-[9px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                    >
                      {{ isEventRawDataVisible(execution.execution_id, idx) ? 'Hide raw data' : 'Show raw data' }}
                    </button>
                    <div v-if="isEventRawDataVisible(execution.execution_id, idx)" class="mt-1">
                      <pre class="text-[8px] bg-slate-900 p-2 rounded overflow-auto max-h-32 font-mono text-slate-400">{{ JSON.stringify(event, null, 2) }}</pre>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div v-else-if="!isLoadingHistory && allHistoryExecutions.length === 0" class="text-center text-slate-500 py-8">
        <div class="text-4xl mb-2">🤖</div>
        <p class="text-sm">No execution history yet</p>
        <p class="text-[10px] mt-1">Run a strategy to see its executions here</p>
      </div>
      
      <div v-if="isLoadingHistory" class="text-center text-slate-500 py-8">
        <div class="inline-block w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-2"></div>
        <p class="text-sm">Loading execution history...</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useAgentLoop } from '../composables/useAgentLoop'

const { 
  executionHistory, 
  isLoadingHistory, 
  fetchExecutionHistory 
} = useAgentLoop()

const historyContainer = ref(null)
const allHistoryExecutions = ref([])
const expandedStrategies = ref(new Set())
const expandedExecutions = ref(new Set())
const eventRawDataVisible = ref(new Map())

const isExecutionExpanded = (executionId) => expandedExecutions.value.has(executionId)
const toggleExecutionDetails = (executionId) => {
  if (expandedExecutions.value.has(executionId)) {
    expandedExecutions.value.delete(executionId)
  } else {
    expandedExecutions.value.add(executionId)
  }
}

const isEventRawDataVisible = (executionId, eventIndex) => {
  const key = `${executionId}-${eventIndex}`
  return eventRawDataVisible.value.get(key) || false
}

const toggleEventRawData = (executionId, eventIndex) => {
  const key = `${executionId}-${eventIndex}`
  eventRawDataVisible.value.set(key, !eventRawDataVisible.value.get(key))
}

// Group executions by strategy name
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
    executions
  }))
})

const toggleStrategy = (strategyName) => {
  if (expandedStrategies.value.has(strategyName)) {
    expandedStrategies.value.delete(strategyName)
  } else {
    expandedStrategies.value.add(strategyName)
  }
}

const isStrategyExpanded = (strategyName) => {
  return expandedStrategies.value.has(strategyName)
}

const loadAllHistory = async () => {
  console.log('[History] Loading history for buythedip')
  await fetchExecutionHistory('buythedip', 500)
  
  if (executionHistory.value && executionHistory.value.length > 0) {
    allHistoryExecutions.value = executionHistory.value.map(exec => ({
      ...exec,
      strategy_name: exec.strategy_name || 'buythedip',
      events: exec.events.filter(e => e.event_type !== 'step_start')
    }))
    console.log('[History] Loaded', allHistoryExecutions.value.length, 'executions')
  } else {
    console.log('[History] No executions found')
  }
}

// Watch for changes in executionHistory
watch(executionHistory, (newVal) => {
  if (newVal && newVal.length > 0) {
    allHistoryExecutions.value = newVal.map(exec => ({
      ...exec,
      strategy_name: exec.strategy_name || 'buythedip',
      events: exec.events.filter(e => e.event_type !== 'step_start')
    }))
  }
}, { deep: true })

const formatDate = (isoString) => {
  if (!isoString) return 'N/A'
  const date = new Date(isoString)
  return date.toLocaleString()
}

const formatTime = (isoString) => {
  if (!isoString) return ''
  const date = new Date(isoString)
  return date.toLocaleTimeString()
}

const getEventTitle = (event) => {
  if (event.event_type === 'strategy_start') return '▶️ START'
  if (event.event_type === 'strategy_complete') return '🏁 COMPLETE'
  if (event.step_index) return `📌 STEP ${event.step_index}/${event.total_steps}`
  return '📋 EVENT'
}

const getEventTitleColor = (event) => {
  if (event.event_type === 'strategy_start') return 'text-emerald-400'
  if (event.event_type === 'strategy_complete') return 'text-emerald-400'
  if (event.status === 'error') return 'text-rose-400'
  return 'text-slate-300'
}

onMounted(() => {
  loadAllHistory()
})

defineExpose({
  loadAllHistory
})
</script>