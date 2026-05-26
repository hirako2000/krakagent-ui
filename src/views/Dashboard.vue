<template>
  <div class="bg-slate-950 p-4 md:p-6">
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      <DashboardCharts />
      <Watchlist />
      <BuySell />
      <StrategyPrompter />
      
      <div class="col-span-full">
        <AgentThread />
      </div>
      
      <div class="col-span-full">
        <Terminal />
      </div>
      <div class="col-span-full">
         <ExecutionLedger />
      </div>
    </div>

      

  </div>
</template>

<script setup>
import Watchlist from '../components/Watchlist.vue'
import StrategyPrompter from '../components/StrategyPrompter.vue'
import AgentThread from '../components/AgentThread.vue'
import Terminal from '../components/Terminal.vue'
import ExecutionLedger from '@/components/ExecutionLedger.vue'
import DashboardCharts from '@/components/DashboardCharts.vue'
import BuySell from '../components/BuySell.vue'
</script>