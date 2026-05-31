<template>
  <div class="p-6">
    <div class="max-w-6xl mx-auto bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      <!-- Tabs -->
      <div class="border-b border-slate-800">
        <div class="flex gap-2 px-4">
          <button 
            @click="activeTab = 'list'"
            :class="activeTab === 'list' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-slate-300'"
            class="px-4 py-2 text-sm font-mono transition-all cursor-pointer"
          >
            All
          </button>
          <button 
            @click="activeTab = 'create'"
            :class="activeTab === 'create' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-slate-300'"
            class="px-4 py-2 text-sm font-mono transition-all cursor-pointer"
          >
            + Create from skills
          </button>
        </div>
      </div>

      <!-- Active Strategies Tab -->
      <div v-if="activeTab === 'list'">
        <!-- Header -->
        <div class="px-4 py-3 border-b border-slate-800 flex justify-between items-center">
          <div>
            <h2 class="text-sm font-semibold text-white flex items-center gap-2">
              <svg class="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Active Strategies
            </h2>
            <p v-if="!isLoading" class="text-[10px] text-slate-500 mt-0.5">{{ strategies.length }} strategy(s) running</p>
            <p v-else class="text-[10px] text-slate-500 mt-0.5">Loading strategies...</p>
          </div>
          <button 
            @click="refreshStrategies" 
            :disabled="isLoading"
            class="text-[10px] cursor-pointer text-slate-400 hover:text-white transition-colors flex items-center gap-1 disabled:opacity-50"
          >
            <svg class="w-3 h-3" :class="{ 'animate-spin': isLoading }" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        <!-- Skeleton Loading -->
        <div v-if="isLoading" class="divide-y divide-slate-800">
          <div v-for="i in 3" :key="i" class="px-4 py-3 animate-pulse">
            <div class="flex items-center gap-3">
              <div class="w-4 h-4 bg-slate-700 rounded"></div>
              <div class="h-4 bg-slate-700 rounded w-32"></div>
              <div class="h-5 bg-slate-700 rounded w-20"></div>
            </div>
            <div class="h-3 bg-slate-700 rounded w-64 mt-2 ml-7"></div>
          </div>
        </div>

        <!-- Strategy List -->
        <div v-else-if="strategies.length > 0" class="divide-y divide-slate-800">
          <div 
            v-for="strategy in strategies" 
            :key="strategy.name"
            class="group"
          >
            <!-- Strategy Header -->
            <div 
              @click="toggleStrategy(strategy.name)"
              class="px-4 py-3 hover:bg-slate-800/50 transition-colors cursor-pointer flex items-center justify-between"
            >
              <div class="flex-1">
                <div class="flex items-center gap-3">
                  <svg 
                    class="w-4 h-4 text-slate-500 transition-transform"
                    :class="{ 'rotate-90': expandedStrategies.has(strategy.name) }"
                    fill="none" 
                    stroke="currentColor" 
                    stroke-width="2" 
                    viewBox="0 0 24 24"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                  <span class="text-sm font-medium text-white">{{ strategy.name }}</span>
                  <span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono">
                    {{ strategy.schedule || 'every_1_minute' }}
                  </span>
                </div>
                <div class="text-[11px] text-slate-400 mt-1 ml-7 line-clamp-1">
                  {{ strategy.description || 'No description' }}
                </div>
              </div>
              <div class="flex items-center gap-2 ml-4">
                <button 
                  @click.stop="openEditModal(strategy)"
                  class="opacity-0 cursor-pointer group-hover:opacity-100 text-slate-400 hover:text-blue-400 transition-all p-1"
                  title="Edit Strategy"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button 
                  @click.stop="openDeleteModal(strategy)"
                  class="opacity-0 cursor-pointer group-hover:opacity-100 text-slate-400 hover:text-red-400 transition-all p-1"
                  title="Delete Strategy"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>

            <!-- Expanded Content -->
            <div 
              v-show="expandedStrategies.has(strategy.name)"
              class="px-4 pb-4 border-t border-slate-800/50 bg-slate-900/50"
            >
              <!-- Description -->
              <div class="bg-slate-800/30 rounded-lg p-3 mt-3">
                <div class="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Description</div>
                <div class="text-xs text-slate-300">{{ strategy.description || 'No description' }}</div>
              </div>

              <!-- Schedule -->
              <div class="bg-slate-800/30 rounded-lg p-3 mt-3">
                <div class="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Schedule</div>
                <div class="text-xs font-mono text-emerald-400">{{ strategy.schedule }}</div>
              </div>

              <!-- Steps -->
              <div class="mt-3">
                <div class="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Steps ({{ strategy.steps?.length || 0 }})</div>
                <div class="space-y-2 max-h-96 overflow-y-auto">
                  <div 
                    v-for="(step, idx) in strategy.steps" 
                    :key="idx"
                    class="bg-slate-800/20 rounded-lg p-2 border border-slate-700/50"
                  >
                    <div class="flex items-center gap-2 mb-1">
                      <span class="text-[9px] font-mono text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">#{{ idx + 1 }}</span>
                      <span class="text-[10px] font-mono text-slate-400">{{ step.type }}</span>
                      <span v-if="step.condition" class="text-[9px] text-emerald-400">condition: {{ step.condition }}</span>
                    </div>
                    <div class="text-[10px] text-slate-500 font-mono break-all">
                      <pre class="whitespace-pre-wrap">{{ JSON.stringify(step, null, 2) }}</pre>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="flex gap-2 mt-3 pt-2">
                <button 
                  @click="openEditModal(strategy)"
                  class="flex-1 cursor-pointer px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-[10px] rounded transition-colors flex items-center justify-center gap-1"
                >
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Edit Strategy
                </button>
                <button 
                  @click="openDeleteModal(strategy)"
                  class="flex-1 cursor-pointer px-3 py-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 text-[10px] rounded transition-colors flex items-center justify-center gap-1"
                >
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Delete Strategy
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="text-center py-8">
          <div class="h-8 w-8 text-slate-400 mb-3 place-self-center" v-html="octopusSvg"></div>
          <p class="text-sm text-slate-400">No active strategies</p>
          <p class="text-[10px] text-slate-500 mt-1">Create a strategy using the template builder above</p>
        </div>
      </div>

      <!-- Create from Template Tab -->
      <div v-else-if="activeTab === 'create'" class="p-4">
        <SkilledStrategy @strategy-generated="onStrategyGenerated" />
      </div>

      <!-- Edit Strategy Modal -->
      <div v-if="editModalOpen" class="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50" @click.self="closeEditModal">
        <div class="bg-slate-900 rounded-xl border border-slate-700 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
          <div class="p-5 border-b border-slate-700">
            <h3 class="text-lg font-semibold text-white">Edit Strategy</h3>
            <p class="text-xs text-slate-400 mt-1">Modify strategy name, description, schedule, or DSL</p>
          </div>
          
          <div class="p-5 space-y-4">
            <!-- Strategy Name -->
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Strategy Name</label>
              <input 
                v-model="editForm.name"
                type="text"
                class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                placeholder="Strategy name"
              >
            </div>

            <!-- Description -->
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Description</label>
              <textarea 
                v-model="editForm.description"
                rows="2"
                class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                placeholder="Strategy description"
              ></textarea>
            </div>

            <!-- Schedule -->
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Schedule</label>
              <select 
                v-model="editForm.schedule"
                class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="every_1_minute">Every 1 minute</option>
                <option value="every_5_minutes">Every 5 minutes</option>
                <option value="every_15_minutes">Every 15 minutes</option>
                <option value="every_1_hour">Every 1 hour</option>
                <option value="every_1_day">Every 1 day</option>
              </select>
            </div>

            <!-- DSL JSON -->
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">DSL Configuration (JSON)</label>
              <textarea 
                v-model="editForm.dsl"
                rows="12"
                class="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-[11px] font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
              ></textarea>
              <p v-if="dslError" class="text-[10px] text-red-400 mt-1">{{ dslError }}</p>
            </div>
          </div>

          <div class="p-5 border-t border-slate-700 flex gap-3">
            <button 
              @click="saveEdit"
              :disabled="isSaving"
              class="flex-1 px-4 py-2 cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span v-if="isSaving" class="flex items-center justify-center gap-2">
                <svg class="w-4 h-4 animate-spin" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </span>
              <span v-else>Save Changes</span>
            </button>
            <button 
              @click="closeEditModal"
              class="flex-1 px-4 py-2 cursor-pointer bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div v-if="deleteModalOpen" class="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50" @click.self="closeDeleteModal">
        <div class="bg-slate-800 rounded-xl border border-slate-700 max-w-md w-full mx-4">
          <div class="p-5 border-b border-slate-700">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div>
                <h3 class="text-lg font-semibold text-white">Delete Strategy</h3>
                <p class="text-xs text-slate-400">This action cannot be undone</p>
              </div>
            </div>
          </div>
          
          <div class="p-5">
            <p class="text-sm text-slate-300">
              Are you sure you want to delete <span class="font-mono text-red-400">{{ deleteTarget?.name }}</span>?
            </p>
            <p class="text-xs text-slate-500 mt-2">The strategy will be removed from the scheduler and cannot be recovered.</p>
          </div>

          <div class="p-5 border-t border-slate-700 flex gap-3">
            <button 
              @click="confirmDelete"
              class="flex-1 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Delete
            </button>
            <button 
              @click="closeDeleteModal"
              class="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { strategiesService } from '../services/strategies.service'
import { useToast } from '../composables/useToast'
import SkilledStrategy from '../components/SkilledStrategy.vue'
import { octopusSvg } from '@/assets/icons'

const { show: showToast } = useToast()

const activeTab = ref('list')
const strategies = ref([])
const isLoading = ref(true)
const expandedStrategies = ref(new Set())
const editModalOpen = ref(false)
const deleteModalOpen = ref(false)
const editForm = ref({
  name: '',
  description: '',
  schedule: '',
  dsl: ''
})
const originalStrategy = ref(null)
const deleteTarget = ref(null)
const isSaving = ref(false)
const dslError = ref('')

const loadStrategies = async () => {
  isLoading.value = true
  try {
    strategies.value = await strategiesService.getStrategies()
  } catch (error) {
    console.error('Failed to load strategies:', error)
    showToast('Error', 'Failed to load strategies', 'error')
  } finally {
    isLoading.value = false
  }
}

const saveEdit = async () => {
  try {
    const parsedDsl = JSON.parse(editForm.value.dsl)
    parsedDsl.name = editForm.value.name.trim()
    parsedDsl.description = editForm.value.description.trim()
    parsedDsl.schedule = editForm.value.schedule
    
    if (!parsedDsl.name || parsedDsl.name === '') {
      showToast('Error', 'Strategy name cannot be empty', 'error')
      return
    }
    
    isSaving.value = true
    
    await strategiesService.updateStrategy(originalStrategy.value.name, parsedDsl)
    showToast('Success', `Strategy "${parsedDsl.name}" has been updated`, 'success')
    
    editModalOpen.value = false
    originalStrategy.value = null
    editForm.value = { name: '', description: '', schedule: '', dsl: '' }
    dslError.value = ''
    
    await loadStrategies()
  } catch (error) {
    if (error instanceof SyntaxError) {
      dslError.value = 'Invalid JSON format. Please check the DSL syntax.'
    } else {
      showToast('Error', error.message || 'Failed to update strategy', 'error')
    }
  } finally {
    isSaving.value = false
  }
}

const toggleStrategy = (name) => {
  if (expandedStrategies.value.has(name)) {
    expandedStrategies.value.delete(name)
  } else {
    expandedStrategies.value.add(name)
  }
}

const openEditModal = (strategy) => {
  originalStrategy.value = strategy
  editForm.value = {
    name: strategy.name,
    description: strategy.description || '',
    schedule: strategy.schedule || 'every_1_minute',
    dsl: JSON.stringify(strategy, null, 2)
  }
  dslError.value = ''
  editModalOpen.value = true
}

const closeEditModal = () => {
  editModalOpen.value = false
  originalStrategy.value = null
  editForm.value = { name: '', description: '', schedule: '', dsl: '' }
  dslError.value = ''
}

const openDeleteModal = (strategy) => {
  deleteTarget.value = strategy
  deleteModalOpen.value = true
}

const closeDeleteModal = () => {
  deleteModalOpen.value = false
  deleteTarget.value = null
}

const confirmDelete = async () => {
  if (!deleteTarget.value) return
  
  try {
    await strategiesService.removeStrategy(deleteTarget.value.name)
    showToast('Strategy Deleted', `"${deleteTarget.value.name}" has been removed`, 'success')
    
    expandedStrategies.value.delete(deleteTarget.value.name)
    closeDeleteModal()
    await loadStrategies()
  } catch (error) {
    showToast('Error', error.message || 'Failed to delete strategy', 'error')
  }
}

const refreshStrategies = async () => {
  await loadStrategies()
}

const onStrategyGenerated = async (strategy) => {
  await loadStrategies()
  activeTab.value = 'list'
  showToast('Success', `Strategy "${strategy.name}" has been created`, 'success')
}

onMounted(() => {
  loadStrategies()
})
</script>