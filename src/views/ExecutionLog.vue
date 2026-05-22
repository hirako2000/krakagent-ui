<template>
  <div class="p-6">
    <!-- Filters -->
    <div class="flex gap-3 mb-6 flex-wrap">
      <select v-model="filter" class="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white">
        <option value="all">All Events</option>
        <option value="trade">Trade Executions</option>
        <option value="signal">Signals</option>
        <option value="error">Errors</option>
      </select>
      <button @click="clearLogs" class="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-300 hover:bg-slate-700 transition-colors">
        Clear Logs
      </button>
    </div>

    <!-- Log Entries -->
    <div class="space-y-2">
      <div v-for="log in filteredLogs" :key="log.id" class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-3 hover:bg-slate-800/70 transition-colors">
        <div class="flex items-start space-x-3">
          <div class="mt-0.5">
            <i :class="getIconClass(log.level)"></i>
          </div>
          <div class="flex-1">
            <div class="flex items-center justify-between mb-1">
              <span class="text-xs text-slate-500">{{ log.time }}</span>
              <span :class="['text-xs px-2 py-0.5 rounded', getTypeClass(log.type)]">{{ log.type }}</span>
            </div>
            <p class="text-sm text-slate-300">{{ log.message }}</p>
          </div>
        </div>
      </div>
      
      <div v-if="filteredLogs.length === 0" class="text-center text-slate-500 py-8">
        No logs to display.
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { logsService } from '../services/logs.service'
import { useToast } from '../composables/useToast'

const { show: showToast } = useToast()
const filter = ref('all')
const logs = ref([])

const filteredLogs = computed(() => {
  if (filter.value === 'all') return logs.value
  return logs.value.filter(log => log.type === filter.value)
})

const getIconClass = (level) => {
  const classes = {
    success: 'fas fa-check-circle text-green-400',
    error: 'fas fa-exclamation-circle text-red-400',
    info: 'fas fa-info-circle text-blue-400'
  }
  return classes[level] || classes.info
}

const getTypeClass = (type) => {
  const classes = {
    trade: 'bg-purple-500/20 text-purple-400',
    signal: 'bg-blue-500/20 text-blue-400',
    error: 'bg-red-500/20 text-red-400'
  }
  return classes[type] || 'bg-slate-500/20 text-slate-400'
}

const loadLogs = async () => {
  logs.value = await logsService.getLogs()
}

const clearLogs = async () => {
  await logsService.clearLogs()
  logs.value = []
  showToast('Logs Cleared', 'All execution logs have been cleared.', 'success')
}

const handleLogAdded = (event) => {
  logs.value.unshift(event.detail)
}

const handleLogsCleared = () => {
  logs.value = []
}

onMounted(async () => {
  await loadLogs()
  window.addEventListener('log-added', handleLogAdded)
  window.addEventListener('logs-cleared', handleLogsCleared)
})

onUnmounted(() => {
  window.removeEventListener('log-added', handleLogAdded)
  window.removeEventListener('logs-cleared', handleLogsCleared)
})
</script>