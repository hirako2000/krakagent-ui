<template>
  <header class="border-b border-slate-800 bg-slate-950 px-6 py-4 flex flex-wrap justify-between items-center gap-4">
    <!-- Brand Title & Details -->
    <div class="flex items-center space-x-3">
      <div class="w-8 h-8 rounded bg-gradient-to-br from-kraken-purple to-cyan-500 flex items-center justify-center font-extrabold text-slate-50 tracking-wider">
        K
      </div>
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-lg font-bold tracking-tight text-white uppercase">Kraken H-Agent Console</h1>
          <span class="text-[0.625rem] bg-kraken-purple/20 text-kraken-purple border border-kraken-purple/30 px-1.5 py-0.5 rounded font-mono">v1.0.0-beta</span>
        </div>
        <p class="text-xs text-slate-400">Rust Core AI Engine &amp; CLI Wrapper Bridge</p>
      </div>
    </div>

    <!-- Connection and CLI status bar -->
    <div class="flex items-center flex-wrap gap-3">
      <!-- Connection Indicator -->
      <div class="flex items-center space-x-2 bg-slate-850 border border-slate-800 rounded-lg px-3 py-1.5 text-xs">
        <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
        <span class="text-slate-300 font-mono">CLI-Core: Connected</span>
      </div>

      <!-- API Key status -->
      <div class="flex items-center space-x-2 bg-slate-850 border border-slate-800 rounded-lg px-3 py-1.5 text-xs">
        <span class="w-2 h-2 rounded bg-amber-500"></span>
        <span class="text-slate-300 font-mono">KRAKEN_API_KEY: SET (MOCK)</span>
      </div>

      <!-- Mode Switcher Toggle (Paper / Live) -->
      <div class="flex items-center bg-slate-950 p-1 border border-slate-800 rounded-xl">
        <button 
          @click="setMode('paper')"
          :class="['px-3.5 py-1.5 text-xs cursor-pointer font-semibold rounded-lg transition-all duration-300', 
                   isPaper ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-lg shadow-emerald-500/10' : 'text-slate-400 hover:text-white']">
          PAPER TRADING
        </button>
        <button 
          @click="setMode('live')"
          :class="['px-3.5 py-1.5 text-xs cursor-pointer font-semibold rounded-lg transition-all duration-300',
                   isLive ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-lg shadow-emerald-500/10' : 'text-slate-400 hover:text-white']">
          LIVE MODE
        </button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { useTradingMode } from '../composables/useTradingMode'

const { isPaper, isLive, setMode } = useTradingMode()
</script>