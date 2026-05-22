<template>
  <div class="p-6">
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- API Settings -->
      <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6">
        <h3 class="text-lg font-semibold text-white mb-4">API Configuration</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm text-slate-300 mb-2">API Key</label>
            <input type="password" v-model="apiKey" class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm" placeholder="Enter API key">
          </div>
          <div>
            <label class="block text-sm text-slate-300 mb-2">API Secret</label>
            <input type="password" v-model="apiSecret" class="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm" placeholder="Enter API secret">
          </div>
          <button @click="testConnection" class="w-full px-4 py-2 bg-blue-600 rounded-lg text-white text-sm font-medium hover:bg-blue-700 transition-colors">
            Test Connection
          </button>
        </div>
      </div>

      <!-- Risk Settings -->
      <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6">
        <h3 class="text-lg font-semibold text-white mb-4">Risk Management</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm text-slate-300 mb-2">Max Position Size (% of portfolio)</label>
            <input type="range" min="0" max="100" v-model="maxPositionSize" class="w-full">
            <div class="text-right text-sm text-slate-400 mt-1">{{ maxPositionSize }}%</div>
          </div>
          <div>
            <label class="block text-sm text-slate-300 mb-2">Max Daily Drawdown</label>
            <input type="number" v-model="maxDrawdown" class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm"> %
          </div>
          <div>
            <label class="flex items-center space-x-2">
              <input type="checkbox" v-model="circuitBreaker" class="w-4 h-4">
              <span class="text-sm text-slate-300">Enable circuit breaker</span>
            </label>
          </div>
        </div>
      </div>

      <!-- Mode Toggle -->
      <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6">
        <h3 class="text-lg font-semibold text-white mb-4">Trading Mode</h3>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-white font-medium">{{ mode === 'paper' ? 'Paper Trading' : 'Live Trading' }}</p>
            <p class="text-sm text-slate-400">{{ mode === 'paper' ? 'No real funds involved' : 'Real funds - CAUTION' }}</p>
          </div>
          <button @click="toggleMode" :class="['relative inline-flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors', mode === 'paper' ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white']">
            Switch to {{ mode === 'paper' ? 'Live' : 'Paper' }}
          </button>
        </div>
        <div v-if="mode === 'paper'" class="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
          <p class="text-xs text-yellow-400">
            <i class="fas fa-shield-alt mr-1"></i> 
            Paper mode active - no real trades will be executed
          </p>
        </div>
      </div>

      <!-- Notifications -->
      <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6">
        <h3 class="text-lg font-semibold text-white mb-4">Notifications</h3>
        <div class="space-y-3">
          <label class="flex items-center justify-between">
            <span class="text-sm text-slate-300">Email alerts on trade execution</span>
            <input type="checkbox" v-model="emailAlerts" class="w-4 h-4">
          </label>
          <label class="flex items-center justify-between">
            <span class="text-sm text-slate-300">Webhook notifications</span>
            <input type="checkbox" v-model="webhookAlerts" class="w-4 h-4">
          </label>
          <label class="flex items-center justify-between">
            <span class="text-sm text-slate-300">Daily performance report</span>
            <input type="checkbox" v-model="dailyReport" class="w-4 h-4" checked>
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useTradingMode } from '../composables/useTradingMode'
import { useToast } from '../composables/useToast'

const { mode, toggleMode } = useTradingMode()
const { show: showToast } = useToast()

const apiKey = ref('••••••••••••••••')
const apiSecret = ref('••••••••••••••••')
const maxPositionSize = ref(20)
const maxDrawdown = ref(5)
const circuitBreaker = ref(true)
const emailAlerts = ref(true)
const webhookAlerts = ref(false)
const dailyReport = ref(true)

const testConnection = () => {
  showToast('Connection Test', 'API connection successful! (Mock)', 'success')
}
</script>