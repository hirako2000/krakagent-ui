<template>
  <div class="bg-slate-900 border border-slate-800 rounded-xl p-4">
    <h2 class="text-xs font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2 mb-4">
      <svg class="w-3.5 h-3.5 text-kraken-purple" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"></path>
      </svg>
      Risk Manager Config
    </h2>

    <div class="space-y-4">
      <!-- Position Limit -->
      <div>
        <div class="flex justify-between text-xs text-slate-300 mb-1">
          <span>Max Limit per Trade</span>
          <span class="font-mono text-cyan-400">{{ formattedPositionSize }}</span>
        </div>
        <input 
          type="range" 
          :value="maxPositionSize"
          @input="updatePositionSize($event.target.value)"
          min="0.01" 
          max="1.00" 
          step="0.01" 
          class="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400">
        <span class="text-[10px] text-slate-500 block mt-1">Applies physical size boundaries on simulated & live CLI payloads.</span>
      </div>

      <!-- Max Drawdown Stop -->
      <div>
        <div class="flex justify-between text-xs text-slate-300 mb-1">
          <span>Circuit Breaker Drawdown Threshold</span>
          <span class="font-mono text-cyan-400">{{ formattedDrawdown }}</span>
        </div>
        <input 
          type="range" 
          :value="maxDrawdown"
          @input="updateDrawdown($event.target.value)"
          min="1" 
          max="25" 
          step="1" 
          class="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400">
        <span class="text-[10px] text-slate-500 block mt-1">If overall loss exceeds threshold, active agent loops instantly shut down.</span>
      </div>

      <!-- Circuit Breaker Toggle -->
      <div class="flex items-center justify-between pt-2">
        <span class="text-xs text-slate-300">Circuit Breaker</span>
        <button 
          @click="circuitBreakerEnabled = !circuitBreakerEnabled"
          :class="['relative cursor-pointer inline-flex h-6 w-11 items-center rounded-full transition-colors', circuitBreakerEnabled ? 'bg-emerald-600' : 'bg-slate-700']">
          <span :class="['inline-block h-4 w-4 transform rounded-full bg-white transition-transform', circuitBreakerEnabled ? 'translate-x-6' : 'translate-x-1']" />
        </button>
      </div>

      <!-- Interactive Rate Limit Behavior selection -->
      <div class="pt-2">
        <span class="text-xs text-slate-300 block mb-2">CLI Rate Limit Mitigation Strategy</span>
        <div class="grid grid-cols-2 gap-2">
          <button 
            @click="setBackoffStrategy('smart')"
            :class="['text-[11px] cursor-pointer font-mono py-1.5 px-2 rounded-lg font-semibold text-center transition-colors', 
                     backoffStrategy === 'smart' ? 'bg-indigo-600 text-white border border-indigo-500' : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800']">
            smart_backoff
          </button>
          <button 
            @click="setBackoffStrategy('fail')"
            :class="['text-[11px] cursor-pointer font-mono py-1.5 px-2 rounded-lg font-semibold text-center transition-colors', 
                     backoffStrategy === 'fail' ? 'bg-indigo-600 text-white border border-indigo-500' : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800']">
            fail_fast
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRiskManager } from '../composables/useRiskManager'

const {
  maxPositionSize,
  maxDrawdown,
  circuitBreakerEnabled,
  backoffStrategy,
  formattedPositionSize,
  formattedDrawdown,
  updatePositionSize,
  updateDrawdown,
  setBackoffStrategy
} = useRiskManager()
</script>