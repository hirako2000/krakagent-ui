<template>
  <div class="flex flex-col min-h-screen">
    <Header />
    <MetricsBar />
    
    <main class="flex-grow">
      <router-view v-if="$route.name" />
      <div v-else class="p-6 text-white">No route matched. Current path: {{ $route.path }}</div>
    </main>

    <ExecutionLedger />
    <Toaster position="bottom-right" richColors />
  </div>
</template>

<script setup>
import Header from './components/Header.vue'
import MetricsBar from './components/MetricsBar.vue'
import ExecutionLedger from './components/ExecutionLedger.vue'
import { Toaster } from 'vue-sonner'
import 'vue-sonner/style.css'
</script>