<template>
  <header class="border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm px-6 py-3 flex flex-wrap justify-between items-center gap-4 sticky top-0 z-50">
    <!-- Brand Title & Details -->
    <router-link to="/" class="flex items-center space-x-3 hover:opacity-80 transition-opacity group">
      <div class="w-9 h-9 flex items-center justify-center bg-slate-800 rounded-lg group-hover:bg-slate-700 transition-colors">
        <img src="../assets/img/favicon-96x96.png" class="w-7 h-7"/>
      </div>
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-lg font-bold tracking-tight text-white uppercase">Krakling</h1>
          <span class="text-[0.625rem] bg-kraken-purple/20 text-kraken-purple border border-kraken-purple/30 px-1.5 py-0.5 rounded font-mono">v0.1.0-beta</span>
        </div>
        <p class="text-[10px] text-slate-500">Rust Core AI Engine &amp; Trading Agent</p>
      </div>
    </router-link>

    <!-- Navigation Links - Fixed width approach -->
    <nav class="flex items-center gap-1 bg-slate-900/50 p-1 rounded-xl border border-slate-800">
      <router-link 
        to="/" 
        class="nav-link"
        :class="{ 'active': $route.path === '/' }"
      >
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
        <span>Dashboard</span>
      </router-link>
      
      <router-link 
        to="/strategies" 
        class="nav-link"
        :class="{ 'active': $route.path === '/strategies' }"
      >
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <span>Strategies</span>
      </router-link>
      
      <router-link 
        to="/executions" 
        class="nav-link"
        :class="{ 'active': $route.path === '/executions' }"
      >
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Executions</span>
      </router-link>
    </nav>

    <!-- Right side - Mode Switcher & Status -->
    <div class="flex items-center gap-3">
      <div class="flex items-center gap-2 bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-800">
        <div class="relative">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        </div>
        <span class="text-[10px] text-slate-400 font-mono">Connected</span>
      </div>

      <div class="flex items-center bg-slate-900 p-0.5 rounded-xl border border-slate-800">
        <button 
          @click="setMode('paper')"
          :class="['px-4 py-1.5 text-[11px] cursor-pointer font-semibold rounded-lg transition-all duration-200', 
                   isPaper ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-500 hover:text-slate-300']">
          PAPER
        </button>
        <button 
          @click="setMode('live')"
          :class="['px-4 py-1.5 text-[11px] cursor-pointer font-semibold rounded-lg transition-all duration-200',
                   isLive ? 'bg-amber-500/20 text-amber-400' : 'text-slate-500 hover:text-slate-300']">
          LIVE
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.nav-link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.375rem 1rem;
  font-size: 0.75rem;
  font-weight: 500;
  border-radius: 0.5rem;
  transition: all 0.2s ease;
  min-width: 105px;
  color: #94a3b8;
}

.nav-link:hover {
  color: white;
  background-color: #1e293b;
}

.nav-link.active {
  background-color: #4f46e5;
  color: white;
}

.nav-link.active {
  box-shadow: none;
}

@media (max-width: 768px) {
  .nav-link {
    min-width: auto;
    padding-left: 0.75rem;
    padding-right: 0.75rem;
  }
}
</style>

<script setup>
import { useTradingMode } from '../composables/useTradingMode'

const { isPaper, isLive, setMode } = useTradingMode()
</script>