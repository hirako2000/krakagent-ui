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
        <AgentExecution :steps="reasoningSteps" />
        
        <div v-if="reasoningSteps.length === 0" class="text-center text-slate-500 py-8">
          <div class="h-12 w-12 text-slate-400 mb-3 place-self-center" v-html="octopusSvg"></div>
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
import AgentExecution from './AgentExecution.vue'
import { historySvg, liveSvg, octopusSvg } from '@/assets/icons'

const { reasoningSteps, activeStrategies, clearSteps, toggleDetails } = useAgentLoop()
const threadContainer = ref(null)
const activeTab = ref('live')

const handleToggleDetails = (stepId) => {
  toggleDetails(stepId)
}

watch(reasoningSteps, async () => {
  await nextTick()
  if (threadContainer.value) {
    threadContainer.value.scrollTop = 0
  }
}, { deep: true })
</script>