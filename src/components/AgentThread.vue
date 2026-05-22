<template>
  <div class="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col flex-grow">
    <div class="flex flex-wrap justify-between items-center pb-4 border-b border-slate-800 gap-2 mb-4">
      <div class="flex items-center space-x-2">
        <span class="relative flex h-3 w-3">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
        </span>
        <div>
          <h2 class="text-sm font-semibold text-white">Agent Core Reasoning Thread</h2>
          <p class="text-[10px] text-slate-500 font-mono">Loop frequency: 8 seconds (Scanning Orderbooks &amp; Tick Feeds)</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button 
          @click="toggle" 
          :class="['text-white text-xs cursor-pointer font-semibold py-1.5 px-3 rounded-lg transition-colors flex items-center gap-1.5', 
                   isActive ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-emerald-600 hover:bg-emerald-500']">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
          <span>{{ isActive ? 'Pause Loop' : 'Start Loop' }}</span>
        </button>
      </div>
    </div>

    <div ref="threadContainer" class="space-y-4 overflow-y-auto max-h-[350px] pr-2 text-xs font-sans min-h-[220px]">
      <div v-for="step in reasoningSteps" :key="step.id" :class="['border-l-2 pl-4 py-1.5 transition-all duration-300', getBorderColor(step.color)]">
        <div class="flex items-center justify-between">
          <span :class="['font-mono font-semibold uppercase text-[10px]', getTextColor(step.color)]">{{ step.title }}</span>
          <span class="text-[10px] text-slate-500 font-mono">{{ step.timestamp }}</span>
        </div>
        <p class="text-slate-300 mt-1 font-sans" v-html="step.content"></p>
        <blockquote v-if="step.quote" class="text-slate-400 bg-slate-950/60 p-2.5 rounded border border-slate-800 font-sans italic mt-1.5">
          {{ step.quote }}
        </blockquote>
        <div v-if="step.execution" class="flex items-center gap-2 mt-2 font-mono text-[10px]">
          <span class="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded font-bold">EXECUTION SUCCESS</span>
          <span class="text-slate-500">Order ID: {{ step.orderId }}</span>
        </div>
      </div>
      
      <div v-if="reasoningSteps.length === 0" class="text-center text-slate-500 py-8">
        No agent activity yet. Start the loop to begin analysis.
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { useAgentLoop } from '../composables/useAgentLoop'

const { isActive, reasoningSteps, toggle } = useAgentLoop()
const threadContainer = ref(null)

const getBorderColor = (color) => {
  const colors = {
    indigo: 'border-indigo-500',
    amber: 'border-amber-500',
    emerald: 'border-emerald-500',
    rose: 'border-rose-500',
    yellow: 'border-yellow-500'
  }
  return colors[color] || 'border-indigo-500'
}

const getTextColor = (color) => {
  const colors = {
    indigo: 'text-indigo-400',
    amber: 'text-amber-500',
    emerald: 'text-emerald-400',
    rose: 'text-rose-400',
    yellow: 'text-yellow-500'
  }
  return colors[color] || 'text-indigo-400'
}

watch(reasoningSteps, async () => {
  await nextTick()
  if (threadContainer.value) {
    threadContainer.value.scrollTop = threadContainer.value.scrollHeight
  }
}, { deep: true })
</script>