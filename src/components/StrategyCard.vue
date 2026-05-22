<template>
  <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6 card-hover">
    <div class="flex items-start justify-between mb-4">
      <div>
        <h3 class="text-lg font-semibold text-white">{{ strategy.name }}</h3>
        <p class="text-sm text-slate-400 mt-1">{{ strategy.type }}</p>
      </div>
      <div class="flex space-x-1">
        <button @click="$emit('toggle', strategy.id)" :class="['p-1.5 rounded-lg transition-colors', strategy.status === 'active' ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' : 'bg-slate-700 text-slate-400 hover:bg-slate-600']">
          <i :class="strategy.status === 'active' ? 'fas fa-pause' : 'fas fa-play'" class="text-xs"></i>
        </button>
        <button class="p-1.5 bg-slate-700 rounded-lg text-slate-400 hover:bg-slate-600 transition-colors">
          <i class="fas fa-edit text-xs"></i>
        </button>
        <button @click="$emit('delete', strategy.id)" class="p-1.5 bg-slate-700 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors">
          <i class="fas fa-trash text-xs"></i>
        </button>
      </div>
    </div>
    <div class="space-y-3">
      <div class="flex justify-between items-center">
        <span class="text-sm text-slate-400">P&L</span>
        <span class="text-lg font-bold text-green-400">{{ strategy.profit }}</span>
      </div>
      <div class="flex justify-between items-center">
        <span class="text-sm text-slate-400">Trades Executed</span>
        <span class="text-sm text-white">{{ strategy.trades }}</span>
      </div>
      <div class="p-3 bg-slate-900/50 rounded-lg">
        <p class="text-xs text-slate-400">Parameters: {{ strategy.params }}</p>
      </div>
      <div class="flex items-center justify-between pt-2">
        <span :class="['text-xs px-2 py-1 rounded-full', strategy.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400']">
          <i class="fas fa-circle mr-1 text-xs"></i>{{ strategy.status.toUpperCase() }}
        </span>
        <span class="text-xs text-slate-500">Last run: 2 min ago</span>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  strategy: {
    type: Object,
    required: true
  }
})

defineEmits(['toggle', 'delete'])
</script>