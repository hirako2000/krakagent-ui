<template>
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
    <!-- Portfolio Performance Chart -->
    <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6">
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-lg font-semibold text-white">Portfolio Performance</h3>
        <button 
          @click="refreshPortfolioChart" 
          class="text-xs text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
          :disabled="isRefreshingPortfolio"
        >
          <svg v-if="!isRefreshingPortfolio" class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
          </svg>
          <svg v-else class="w-3 h-3 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Refresh
        </button>
      </div>
      <div v-if="isLoadingPortfolio" class="flex justify-center items-center h-64">
        <div class="w-full space-y-3">
          <div class="h-48 bg-slate-700/50 rounded animate-pulse"></div>
        </div>
      </div>
      <canvas v-show="!isLoadingPortfolio" ref="portfolioChartCanvas"></canvas>
    </div>
    
    <!-- Asset Allocation Chart -->
    <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6">
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-lg font-semibold text-white">Asset Allocation</h3>
        <button 
          @click="refreshAllocationChart" 
          class="text-xs text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
          :disabled="isRefreshingAllocation"
        >
          <svg v-if="!isRefreshingAllocation" class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
          </svg>
          <svg v-else class="w-3 h-3 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Refresh
        </button>
      </div>
      
      <div v-if="isLoadingAllocation" class="flex justify-center items-center h-48">
        <div class="w-48 h-48 rounded-full bg-slate-700/50 animate-pulse flex items-center justify-center">
          <svg class="w-8 h-8 animate-spin text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      </div>
      
      <canvas v-show="!isLoadingAllocation && allocationData.length > 0" ref="allocationChartCanvas" style="max-width: 300px; max-height: 200px; margin: 0 auto;"></canvas>
      
      <div v-if="!isLoadingAllocation && allocationData.length === 0" class="text-center text-slate-400 text-sm py-8">
        <p>No account balance found.</p>
        <p class="text-xs mt-2">Try initializing paper trading in the terminal:</p>
        <code class="text-cyan-400 text-xs mt-1 block">paper init --balance 10000</code>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import Chart from 'chart.js/auto'
import { accountService } from '../services/account.service'

const portfolioChartCanvas = ref(null)
const allocationChartCanvas = ref(null)
let portfolioChart = null
let allocationChart = null
const isRefreshingPortfolio = ref(false)
const isRefreshingAllocation = ref(false)
const isLoadingPortfolio = ref(true)
const isLoadingAllocation = ref(true)
const allocationData = ref([])

const generateChartColors = (count) => {
  const colors = ['#5841D8', '#00E6FF', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4']
  return colors.slice(0, count)
}

const initPortfolioChart = () => {
  const ctx = portfolioChartCanvas.value?.getContext('2d')
  if (!ctx) return false
  
  if (portfolioChart) portfolioChart.destroy()
  
  portfolioChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
      datasets: [{
        label: 'Portfolio Value',
        data: [112000, 118500, 115200, 121800, 119500, 124532],
        borderColor: '#5841D8',
        backgroundColor: 'rgba(88, 65, 216, 0.1)',
        tension: 0.4,
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { labels: { color: '#cbd5e1' } }
      },
      scales: {
        y: { ticks: { color: '#cbd5e1' }, grid: { color: '#334155' } },
        x: { ticks: { color: '#cbd5e1' }, grid: { color: '#334155' } }
      }
    }
  })
  return true
}

const drawChart = () => {
  const ctx = allocationChartCanvas.value?.getContext('2d')
  if (!ctx || allocationData.value.length === 0) return
  
  if (allocationChart) allocationChart.destroy()
  
  const validAssets = allocationData.value.filter(a => a.valueUsd > 0)
  if (validAssets.length === 0) return
  
  const labels = validAssets.map(a => a.displayName || a.asset)
  const values = validAssets.map(a => a.valueUsd)
  const total = values.reduce((s, v) => s + v, 0)
  const percentages = values.map(v => (v / total) * 100)
  const colors = generateChartColors(validAssets.length)
  
  allocationChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: percentages,
        backgroundColor: colors,
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#cbd5e1', font: { size: 11 } } },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const asset = validAssets[ctx.dataIndex]
              return `${ctx.label}: ${ctx.parsed.toFixed(2)}% ($${asset.valueUsd.toLocaleString()} / ${asset.amount.toFixed(4)} units)`
            }
          }
        }
      },
      cutout: '60%'
    }
  })
}

const loadData = async () => {
  try {
    const assets = await accountService.getAllocations()
    allocationData.value = assets
    return assets
  } catch (error) {
    console.error('Failed to load allocation data:', error)
    allocationData.value = []
    return []
  }
}

const updateCharts = async () => {
  await loadData()
  await nextTick()
  drawChart()
}

const refreshPortfolioChart = async () => {
  if (isRefreshingPortfolio.value) return
  isRefreshingPortfolio.value = true
  try {
    if (portfolioChart) {
      const newValue = 120000 + Math.random() * 10000
      const newData = [...portfolioChart.data.datasets[0].data.slice(1), newValue]
      portfolioChart.data.datasets[0].data = newData
      portfolioChart.update()
    }
  } finally {
    isRefreshingPortfolio.value = false
  }
}

const refreshAllocationChart = async () => {
  if (isRefreshingAllocation.value) return
  isRefreshingAllocation.value = true
  isLoadingAllocation.value = true
  try {
    await updateCharts()
  } finally {
    isLoadingAllocation.value = false
    isRefreshingAllocation.value = false
  }
}

onMounted(async () => {
  // Portfolio chart
  await nextTick()
  initPortfolioChart()
  isLoadingPortfolio.value = false
  
  // Allocation chart
  isLoadingAllocation.value = true
  await updateCharts()
  isLoadingAllocation.value = false
})

onUnmounted(() => {
  if (portfolioChart) portfolioChart.destroy()
  if (allocationChart) allocationChart.destroy()
})
</script>