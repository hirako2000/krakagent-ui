<template>
  <div class="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col flex-grow">
    <div class="flex flex-wrap justify-between items-center pb-4 border-b border-slate-800 gap-2 mb-4">
      <div class="flex items-center gap-4">
        <div class="flex items-center space-x-2">
          <span class="relative flex h-3 w-3">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
          </span>
          <div>
            <h2 class="text-sm font-semibold text-white">Strategy Execution Thread</h2>
            <p class="text-[10px] text-slate-500 font-mono">
              {{ activeStrategies().length }} active strategy(ies) running
            </p>
          </div>
        </div>
        
        <!-- Tab Buttons moved here -->
        <div class="flex items-center gap-1 ml-4">
          <button 
            @click="activeTab = 'live'" 
            :class="['text-white text-xs cursor-pointer font-semibold py-1.5 px-3 rounded-lg transition-colors flex items-center gap-1.5',
                     activeTab === 'live' ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-slate-700 hover:bg-slate-600']">
            <span v-html="liveSvg" class="text-neutral-300 w-4 h-4"></span>
            <span>Live</span>
          </button>
          <button 
            @click="activeTab = 'history'" 
            :class="['text-white text-xs cursor-pointer font-semibold py-1.5 px-3 rounded-lg transition-colors flex items-center gap-1.5',
                     activeTab === 'history' ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-slate-700 hover:bg-slate-600']">
            <span v-html="historySvg" class="text-neutral-300 w-4 h-4"></span>
            <span>History</span>
          </button>
        </div>
      </div>
      
      <div class="flex items-center gap-2">
        <button 
          v-if="activeTab === 'live'"
          @click="clearSteps" 
          class="text-white text-xs cursor-pointer font-semibold py-1.5 px-3 rounded-lg transition-colors bg-slate-700 hover:bg-slate-600 flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          <span>Clear</span>
        </button>
      </div>
    </div>

    <!-- Live Tab Content -->
    <div v-if="activeTab === 'live'">
      <div ref="threadContainer" class="space-y-4 overflow-y-auto max-h-[450px] pr-2 text-xs font-sans min-h-[220px]">
        <div 
          v-for="step in reasoningSteps" 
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
              <div class="text-slate-300 inline-flex">
                <span v-if="step.status === 'success'" v-html="checkedSvg" class="h-4 w-4 text-green-300 mr-1"></span>
                <span v-if="!step.status === 'success'">❌</span>
                {{ step.description || 'Step completed' }}
                <span v-if="step.status === 'success' && step.duration_ms" class="text-slate-500 ml-2">({{ step.duration_ms }}ms)</span>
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
          
          <div v-if="step.rawData" class="mt-2">
            <button 
              @click="toggleDetails(step.id)" 
              class="text-[10px] text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1"
            >
              <svg v-if="!step.showDetails" class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
              <svg v-else class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
              </svg>
              <span>{{ step.showDetails ? 'Hide details' : 'Show details' }}</span>
            </button>
            
            <div v-if="step.showDetails" class="mt-2">
              <pre class="text-[9px] bg-slate-900 p-2 rounded overflow-auto max-h-48 font-mono text-slate-400">{{ JSON.stringify(step.rawData, null, 2) }}</pre>
            </div>
          </div>
        </div>
        
        <div v-if="reasoningSteps.length === 0" class="text-center text-slate-500 py-8">
          <div class="h-12 w-12 text-slate-400 mb-3 place-self-center " v-html="octopusSvg"></div>
          <p class="text-sm">No strategy executions yet</p>
          <p class="text-[10px] mt-1">Add a strategy and it will appear here automatically</p>
        </div>
      </div>
    </div>

    <!-- History Tab Content -->
    <AgentThreadHistory v-if="activeTab === 'history'" />
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { useAgentLoop } from '../composables/useAgentLoop'
import AgentThreadHistory from './AgentThreadHistory.vue'
import { checkedSvg, historySvg, liveSvg, octopusSvg } from '@/assets/icons'

const { reasoningSteps, activeStrategies, clearSteps, toggleDetails } = useAgentLoop()
const threadContainer = ref(null)
const activeTab = ref('live')

const getBorderColor = (step) => {
  if (step.status === 'error') return 'border-rose-500'
  if (step.type === 'strategy_start') return 'border-indigo-500'
  if (step.type === 'strategy_complete') return 'border-emerald-500'
  return 'border-slate-600'
}

const getTextColor = (step) => {
  if (step.status === 'error') return 'text-rose-400'
  if (step.type === 'strategy_start') return 'text-indigo-400'
  if (step.type === 'strategy_complete') return 'text-emerald-400'
  return 'text-slate-400'
}

const getTitle = (step) => {
  if (step.type === 'strategy_start') return `STRATEGY START: ${step.strategy}`
  if (step.type === 'strategy_complete') return `COMPLETE: ${step.strategy}`
  if (step.step_index) return `STEP ${step.step_index}/${step.total_steps}`
  return 'AGENT EVENT'
}

watch(reasoningSteps, async () => {
  await nextTick()
  if (threadContainer.value) {
    threadContainer.value.scrollTop = 0
  }
}, { deep: true })
</script>