<template>
  <div class="p-6">
    <!-- Add Strategy Card -->
    <div class="bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-lg border border-blue-500/30 p-6 mb-6">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-lg font-semibold text-white mb-2">Create New Strategy</h3>
          <p class="text-sm text-slate-400">Describe your strategy in natural language or use templates</p>
        </div>
        <button @click="openModal" class="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg text-white text-sm font-medium hover:shadow-lg transition-all">
          <i class="fas fa-plus mr-2"></i>New Strategy
        </button>
      </div>
    </div>

    <!-- Strategy Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <StrategyCard 
        v-for="strategy in strategies" 
        :key="strategy.id" 
        :strategy="strategy"
        @toggle="toggleStrategy"
        @delete="deleteStrategy"
      />
    </div>

    <!-- Strategy Modal -->
    <StrategyModal 
      :isOpen="modalOpen" 
      @close="closeModal"
      @create="addStrategy"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import StrategyCard from '../components/StrategyCard.vue'
import StrategyModal from '../components/StrategyModal.vue'
import { strategiesService } from '../services/strategies.service'
import { useToast } from '../composables/useToast'

const { show: showToast } = useToast()
const modalOpen = ref(false)
const strategies = ref([])

const loadStrategies = async () => {
  strategies.value = await strategiesService.getStrategies()
}

const openModal = () => {
  modalOpen.value = true
}

const closeModal = () => {
  modalOpen.value = false
}

const addStrategy = async (strategyData) => {
  const newStrategy = await strategiesService.addStrategy(strategyData)
  strategies.value.unshift(newStrategy)
  showToast('Strategy Created', `${strategyData.name} has been added successfully.`, 'success')
  closeModal()
}

const toggleStrategy = async (id) => {
  const strategy = strategies.value.find(s => s.id === id)
  if (strategy) {
    const newStatus = strategy.status === 'active' ? 'paused' : 'active'
    await strategiesService.updateStrategy(id, { status: newStatus })
    strategy.status = newStatus
    showToast('Strategy Updated', `${strategy.name} is now ${newStatus}.`, 'success')
  }
}

const deleteStrategy = async (id) => {
  await strategiesService.deleteStrategy(id)
  strategies.value = strategies.value.filter(s => s.id !== id)
  showToast('Strategy Deleted', 'Strategy has been removed.', 'success')
}

const handleStrategyAdded = (event) => {
  strategies.value.unshift(event.detail)
}

const handleStrategyUpdated = (event) => {
  const index = strategies.value.findIndex(s => s.id === event.detail.id)
  if (index > -1) {
    strategies.value[index] = event.detail
  }
}

const handleStrategyDeleted = (event) => {
  strategies.value = strategies.value.filter(s => s.id !== event.detail.id)
}

onMounted(async () => {
  await loadStrategies()
  window.addEventListener('strategy-added', handleStrategyAdded)
  window.addEventListener('strategy-updated', handleStrategyUpdated)
  window.addEventListener('strategy-deleted', handleStrategyDeleted)
})

onUnmounted(() => {
  window.removeEventListener('strategy-added', handleStrategyAdded)
  window.removeEventListener('strategy-updated', handleStrategyUpdated)
  window.removeEventListener('strategy-deleted', handleStrategyDeleted)
})
</script>