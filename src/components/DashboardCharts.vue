<template>
    <!-- Asset Allocation Chart -->
    <div class="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-6">
        <div class="flex justify-between items-center mb-4">
            <h3 class="text-md font-semibold text-white">Asset Allocation</h3>
            <button @click="refreshAllocationChart"
                class="text-xs cursor-pointer text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
                :disabled="isRefreshingAllocation">
                <svg v-if="!isRefreshingAllocation" class="w-3 h-3" fill="none" stroke="currentColor"
                    viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15">
                    </path>
                </svg>
                <svg v-else class="w-3 h-3 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
                    </path>
                </svg>
                Refresh
            </button>
        </div>

        <div v-if="isLoadingAllocation" class="flex justify-center items-center h-64">
            <div class="w-48 h-48 rounded-full bg-slate-700/50 animate-pulse flex items-center justify-center">
                <svg class="w-8 h-8 animate-spin text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none"
                    viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
                    </path>
                </svg>
            </div>
        </div>

        <div v-show="!isLoadingAllocation && allocationData.length > 0">
            <!-- Pie Chart -->
            <div class="flex justify-center">
                <canvas ref="allocationChartCanvas" style="width: 100%; max-width: 300px; max-height: 280px;"></canvas>
            </div>

            <!-- Custom Legend - Single column with proper wrapping -->
            <div class="mt-4 max-h-32 overflow-y-auto custom-scrollbar">
                <div class="space-y-1">
                    <div v-for="(asset, idx) in allocationData.filter(a => a.valueUsd > 0)" :key="asset.asset"
                        class="flex items-center justify-between px-2 py-1 rounded hover:bg-slate-700/50 transition-colors">
                        <div class="flex items-center gap-1.5 flex-1 min-w-0">
                            <div class="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                :style="{ backgroundColor: chartColors[idx % chartColors.length] }"></div>
                            <span class="text-[10px] text-slate-300 truncate">{{ asset.displayName || asset.asset
                                }}</span>
                        </div>
                        <span class="text-[10px] text-slate-400 font-mono flex-shrink-0 ml-2">{{ ((asset.valueUsd /
                            totalValue) * 100).toFixed(1) }}%</span>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="!isLoadingAllocation && allocationData.length === 0" class="text-center text-slate-400 text-sm py-8">
            <p>No account balance found.</p>
            <p class="text-xs mt-2">Try initializing paper trading in the terminal:</p>
            <code class="text-cyan-400 text-xs mt-1 block">paper init --balance 10000</code>
        </div>

        <!-- View Portfolio Button - aligned to bottom -->
        <div v-if="!isLoadingAllocation && allocationData.length > 0" class="mt-6 pt-4 border-t border-slate-700">
            <router-link to="/portfolio"
                class="w-full flex items-center justify-center gap-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 rounded-lg transition-colors text-sm font-medium">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z">
                    </path>
                </svg>
                View Full Portfolio
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                </svg>
            </router-link>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, computed } from 'vue'
import Chart from 'chart.js/auto'
import { accountService } from '../services/account.service'
import { marketDataService } from '../services/marketData.service'
import { websocketService } from '../services/websocket.service'

const allocationChartCanvas = ref(null)
let allocationChart = null
const isRefreshingAllocation = ref(false)
const isLoadingAllocation = ref(true)
const allocationData = ref([])

const chartColors = ['#5841D8', '#00E6FF', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4']

const totalValue = computed(() => {
    return allocationData.value.filter(a => a.valueUsd > 0).reduce((sum, a) => sum + a.valueUsd, 0)
})

const generateChartColors = (count) => {
    return chartColors.slice(0, count)
}

const loadAllocationDataFresh = async () => {
    try {
        // Wait for WebSocket connection first
        if (!websocketService.isConnected) {
            await websocketService.connect()
        }

        // Wait for market data service to be ready
        await marketDataService.init()

        // Small delay to ensure first balance arrives
        await new Promise(resolve => setTimeout(resolve, 1000))

        // Retry up to 3 times if no assets found
        let retries = 0
        let assets = []

        while (retries < 3 && assets.length === 0) {
            const portfolio = await accountService.getPortfolioWithValues()
            assets = portfolio.assets || []

            if (assets.length === 0) {
                await new Promise(resolve => setTimeout(resolve, 1000))
                retries++
            }
        }

        allocationData.value = assets
        return assets
    } catch (error) {
        console.error('Failed to load allocation data:', error)
        allocationData.value = []
        return []
    }
}

const drawChart = () => {
    const canvas = allocationChartCanvas.value
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const validAssets = allocationData.value.filter(a => a.valueUsd > 0)
    if (validAssets.length === 0) {
        return
    }

    if (allocationChart) allocationChart.destroy()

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
                legend: {
                    display: false // Hide default legend, use custom scrollable one instead
                },
                tooltip: {
                    position: 'nearest',
                    callbacks: {
                        label: (ctx) => {
                            const asset = validAssets[ctx.dataIndex]
                            const percentage = ctx.parsed.toFixed(2)
                            const valueUsd = asset.valueUsd.toLocaleString()
                            const amount = asset.amount.toFixed(4)
                            return `${ctx.label}: ${percentage}% ($${valueUsd} / ${amount} ${asset.asset})`
                        }
                    },
                    bodyAlign: 'left',
                    titleAlign: 'center',
                    padding: 10,
                    caretSize: 8,
                    caretPadding: 8,
                    cornerRadius: 6,
                    displayColors: true,
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#f1f5f9',
                    bodyColor: '#cbd5e1',
                    borderColor: 'rgba(0, 230, 255, 0.3)',
                    borderWidth: 1
                }
            },
            cutout: '60%',
            layout: {
                padding: {
                    top: 10,
                    bottom: 10,
                    left: 10,
                    right: 10
                }
            }
        }
    })
}

const refreshAllocationChart = async () => {
    if (isRefreshingAllocation.value) return
    isRefreshingAllocation.value = true
    isLoadingAllocation.value = true
    try {
        await loadAllocationDataFresh()
        await nextTick()
        drawChart()
    } finally {
        isLoadingAllocation.value = false
        isRefreshingAllocation.value = false
    }
}

// Also refresh when balance updates arrive
const onBalanceUpdate = () => {
    refreshAllocationChart()
}

onMounted(async () => {
    isLoadingAllocation.value = true
    try {
        await loadAllocationDataFresh()
        await nextTick()
        drawChart()
    } catch (error) {
        console.error('Chart mount error:', error)
    } finally {
        isLoadingAllocation.value = false
    }

    // Listen for balance updates to refresh chart
    window.addEventListener('balance-updated', onBalanceUpdate)
})

onUnmounted(() => {
    if (allocationChart) allocationChart.destroy()
    window.removeEventListener('balance-updated', onBalanceUpdate)
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
    width: 4px;
}

.custom-scrollbar::-webkit-scrollbar-track {
    background: #1e293b;
    border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
    background: #475569;
    border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #5b6e8c;
}
</style>