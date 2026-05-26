<template>
  <div class="flex flex-col min-h-screen">
    <Header />
    <MetricsBar />
    
    <main class="flex-grow">
      <router-view />
    </main>

    <Toaster position="bottom-right" richColors />
  </div>
</template>

<script setup>
import Header from '@/components/Header.vue'
import MetricsBar from '@/components/MetricsBar.vue'
import { Toaster } from 'vue-sonner'
import 'vue-sonner/style.css'
</script>