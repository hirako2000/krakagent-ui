<template>
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
    <!-- Portfolio Performance Chart -->
    <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6">
      <h3 class="text-lg font-semibold text-white mb-4">Portfolio Performance</h3>
      <canvas ref="portfolioChartCanvas"></canvas>
    </div>
    
    <!-- Asset Allocation Chart -->
    <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6">
      <h3 class="text-lg font-semibold text-white mb-4">Asset Allocation</h3>
      <canvas ref="allocationChartCanvas"></canvas>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import Chart from 'chart.js/auto'

const portfolioChartCanvas = ref(null)
const allocationChartCanvas = ref(null)
let portfolioChart = null
let allocationChart = null
let updateInterval = null

const initPortfolioChart = () => {
  const ctx = portfolioChartCanvas.value?.getContext('2d')
  if (!ctx) return
  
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

const initAllocationChart = () => {
  const ctx = allocationChartCanvas.value?.getContext('2d')
  if (!ctx) return
  
  allocationChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['BTC', 'ETH', 'SOL', 'USDT', 'Other'],
      datasets: [{
        data: [45, 25, 15, 10, 5],
        backgroundColor: ['#5841D8', '#00E6FF', '#10b981', '#f59e0b', '#ef4444']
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
}

const updatePortfolioData = () => {
  if (!portfolioChart) return
  
  const newValue = 120000 + Math.random() * 10000
  const newData = [...portfolioChart.data.datasets[0].data.slice(1), newValue]
  portfolioChart.data.datasets[0].data = newData
  portfolioChart.update()
}

onMounted(() => {
  initPortfolioChart()
  initAllocationChart()
  updateInterval = setInterval(updatePortfolioData, 5000)
})

onUnmounted(() => {
  if (updateInterval) clearInterval(updateInterval)
  if (portfolioChart) portfolioChart.destroy()
  if (allocationChart) allocationChart.destroy()
})
</script>