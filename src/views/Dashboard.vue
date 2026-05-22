<template>
  <div class="bg-slate-950 p-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
    <!-- Left 8 Columns -->
    <div class="xl:col-span-8 flex flex-col gap-6">
      <!-- Charts Row -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <!-- Portfolio Performance Chart -->
        <div class="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h3 class="text-lg font-semibold text-white mb-4">Portfolio Performance</h3>
          <canvas ref="portfolioChartCanvas" class="w-full h-64"></canvas>
        </div>
        
        <!-- Asset Allocation Chart -->
        <div class="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h3 class="text-lg font-semibold text-white mb-4">Asset Allocation</h3>
          <canvas ref="allocationChartCanvas" class="w-full h-64"></canvas>
        </div>
      </div>
      
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Watchlist />
        <StrategyPrompter />
      </div>
      <AgentThread />
    </div>

    <!-- Right 4 Columns -->
    <div class="xl:col-span-4 flex flex-col gap-6">
      <RiskManager />
      <Terminal />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import Chart from 'chart.js/auto'
import { accountService } from '../services/account.service'
import Watchlist from '../components/Watchlist.vue'
import StrategyPrompter from '../components/StrategyPrompter.vue'
import AgentThread from '../components/AgentThread.vue'
import RiskManager from '../components/RiskManager.vue'
import Terminal from '../components/Terminal.vue'

const portfolioChartCanvas = ref(null)
const allocationChartCanvas = ref(null)
let portfolioChart = null
let allocationChart = null
let updateInterval = null

const generateChartColors = (count) => {
  const colors = ['#5841D8', '#00E6FF', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4']
  return colors.slice(0, count)
}

const initPortfolioChart = async () => {
  const ctx = portfolioChartCanvas.value?.getContext('2d')
  if (!ctx) return
  
  const pnl = await accountService.getPnL()
  const chartLabels = pnl.history.map(h => h.date)
  const chartValues = pnl.history.map(h => h.value)
  
  portfolioChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: chartLabels,
      datasets: [{
        label: 'Portfolio Value',
        data: chartValues,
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
        legend: { 
          labels: { color: '#cbd5e1' } 
        }
      },
      scales: {
        y: { 
          ticks: { color: '#cbd5e1' }, 
          grid: { color: '#334155' } 
        },
        x: { 
          ticks: { color: '#cbd5e1' }, 
          grid: { color: '#334155' } 
        }
      }
    }
  })
}

const initAllocationChart = async () => {
  const ctx = allocationChartCanvas.value?.getContext('2d')
  if (!ctx) return
  
  const holdings = await accountService.getHoldings('paper')
  
  if (holdings.length === 0) {
    // No holdings, show empty state
    allocationChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['No Holdings'],
        datasets: [{
          data: [1],
          backgroundColor: ['#334155']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { 
            position: 'bottom', 
            labels: { color: '#cbd5e1' } 
          }
        }
      }
    })
    return
  }
  
  const labels = holdings.map(h => h.asset)
  const values = holdings.map(h => h.allocation)
  const backgroundColors = generateChartColors(holdings.length)
  
  allocationChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: backgroundColors
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { 
          position: 'bottom', 
          labels: { color: '#cbd5e1' } 
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const label = context.label || ''
              const value = context.parsed || 0
              return `${label}: ${value.toFixed(2)}%`
            }
          }
        }
      }
    }
  })
}

const updatePortfolioData = async () => {
  if (!portfolioChart) return
  
  const pnl = await accountService.getPnL()
  const newValues = pnl.history.map(h => h.value)
  portfolioChart.data.datasets[0].data = newValues
  portfolioChart.update()
}

const updateAllocationData = async () => {
  if (!allocationChart) return
  
  const holdings = await accountService.getHoldings('paper')
  
  if (holdings.length === 0) {
    allocationChart.data.labels = ['No Holdings']
    allocationChart.data.datasets[0].data = [1]
    allocationChart.data.datasets[0].backgroundColor = ['#334155']
    allocationChart.update()
    return
  }
  
  const labels = holdings.map(h => h.asset)
  const values = holdings.map(h => h.allocation)
  const backgroundColors = generateChartColors(holdings.length)
  
  allocationChart.data.labels = labels
  allocationChart.data.datasets[0].data = values
  allocationChart.data.datasets[0].backgroundColor = backgroundColors
  allocationChart.update()
}

onMounted(async () => {
  await initPortfolioChart()
  await initAllocationChart()
  updateInterval = setInterval(() => {
    updatePortfolioData()
    updateAllocationData()
  }, 5000)
})

onUnmounted(() => {
  if (updateInterval) clearInterval(updateInterval)
  if (portfolioChart) portfolioChart.destroy()
  if (allocationChart) allocationChart.destroy()
})

console.log('Dashboard component is mounted!')
</script>