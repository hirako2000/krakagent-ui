<template>
  <div class="space-y-4">
    <!-- Category Selection -->
    <div v-if="!selectedCategory">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          v-for="category in categories"
          :key="category.id"
          @click="selectedCategory = category"
          class="p-4 bg-slate-800/50 justify-items-center cursor-pointer hover:bg-slate-800 rounded-lg border border-slate-700 transition-all text-left group"
        >
          <div v-html="category.icon" class="w-8 h-8 mb-2 place-self-center text-cyan-400 group-hover:text-cyan-300 transition-colors"></div>
          <div class="text-sm font-semibold text-white">{{ category.name }}</div>
          <div class="text-xs text-slate-400 mt-1">{{ category.description }}</div>
        </button>
      </div>
    </div>

    <!-- Skill Selection -->
    <div v-else-if="selectedCategory && !selectedSkill">
      <div class="flex items-center gap-2 mb-4">
        <button @click="selectedCategory = null" class="text-slate-400 cursor-pointer hover:text-white transition-colors">← Back</button>
        <h3 class="text-sm font-semibold text-white">{{ selectedCategory.name }} Skills</h3>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          v-for="skill in selectedCategory.skills"
          :key="skill.id"
          @click="selectSkill(skill)"
          class="text-left p-4 cursor-pointer bg-slate-800/50 hover:bg-slate-800 rounded-lg border border-slate-700 transition-all"
        >
          <div class="text-sm font-semibold text-white">{{ skill.name }}</div>
          <div class="text-xs text-slate-400 mt-1">{{ skill.description }}</div>
        </button>
      </div>
    </div>

    <!-- Skill Component -->
    <div v-else-if="selectedSkill">
      <div class="flex items-center gap-2 mb-4">
        <button @click="selectedSkill = null; selectedCategory = null" class="text-slate-400 cursor-pointer hover:text-white transition-colors">← Back</button>
        <h3 class="text-sm font-semibold text-white">{{ selectedSkill.name }}</h3>
      </div>
      <component 
        :is="selectedSkill.component" 
        @strategy-generated="onStrategyGenerated"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, markRaw } from 'vue'
import EqualWeightRebalancer from '@/skills/rebalancing/EqualWeightRebalancer.vue'
import FixedRatioRebalancer from '@/skills/rebalancing/FixedRatioRebalancer.vue'
import TimeBasedDCA from '@/skills/dca/TimeBasedDCA.vue'
import MovingAverageDCA from '@/skills/dca/MovingAverageDCA.vue'
import Grid from '@/skills/grid/Grid.vue'
import StopLoss from '@/skills/risk/StopLoss.vue'

import { rebalancingSvg, dcaSvg, gridSvg, shieldSvg } from '@/assets/icons'

const emit = defineEmits(['strategy-generated'])

// Use markRaw to prevent Vue from making components reactive
const categories = ref([
  {
    id: 'rebalancing',
    name: 'Rebalancing',
    description: 'Maintain target allocations',
    icon: rebalancingSvg,
    skills: [
      { id: 'equal_weight', name: 'Equal Weight Rebalancer', description: 'Equal USD value across assets', component: markRaw(EqualWeightRebalancer) },
      { id: 'fixed_ratio', name: 'Fixed Ratio Rebalancer', description: 'Custom percentage allocations', component: markRaw(FixedRatioRebalancer) }
    ]
  },
    {
    id: 'dca',
    name: 'Dollar Cost Averaging',
    description: 'Buy fixed amounts regularly',
    icon: dcaSvg,
    skills: [
        { id: 'time_dca', name: 'Time-Based DCA', description: 'Buy fixed amount at regular intervals', component: markRaw(TimeBasedDCA) },
        { id: 'ma_dca', name: 'Moving Average DCA', description: 'Buy only when price is below moving average', component: markRaw(MovingAverageDCA) }
    ]
    },
  {
    id: 'grid',
    name: 'Grid Trading',
    description: 'Limit orders at price levels',
    icon: gridSvg,
    skills: [
        { id: 'simple_grid', name: 'Simple Grid', description: 'A multi level grid strategy to profit from market fluctuations', component: markRaw(Grid) },
    ]
  },
  {
    id: 'risk',
    name: 'Risk Management',
    description: 'Protect your portfolio',
    icon: shieldSvg,
    skills: [
      { id: 'stop_loss', name: 'Stop Loss', description: 'Sell when price drops below threshold', component: markRaw(StopLoss) }
    ]
  }
])

const selectedCategory = ref(null)
const selectedSkill = ref(null)

const selectSkill = (skill) => {
  selectedSkill.value = skill
}

const onStrategyGenerated = (strategy) => {
  emit('strategy-generated', strategy)
  selectedCategory.value = null
  selectedSkill.value = null
}
</script>