<template>
  <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
    <div>
      <div class="flex justify-between items-center mb-3">
        <h2 class="text-xs font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-2">
          <svg class="w-3.5 h-3.5 text-kraken-purple" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"></path>
          </svg>
          Prompt Strategy Generator
        </h2>
        <span class="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-mono font-medium">LLM Core Ready</span>
      </div>
      <p class="text-xs text-slate-400 mb-3">Describe your strategy in plain English. The AI will create and activate it automatically.</p>
      
      <textarea 
        v-model="promptText"
        rows="3" 
        class="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-kraken-purple font-sans transition-colors resize-none" 
        placeholder="Example: Buy 0.001 BTC when price is above 50-day SMA and no position. Sell when price below 50-day SMA and position exists. Run every minute."
        :disabled="isGenerating">
      </textarea>
      
      <div v-if="lastGeneratedStrategy" class="mt-3 p-2 bg-slate-800/50 rounded-lg border border-slate-700">
        <div class="flex items-center justify-between mb-2">
          <span class="text-[10px] font-mono text-emerald-400">✓ Strategy Activated</span>
          <button 
            @click="clearPreview" 
            class="text-[10px] text-slate-500 hover:text-slate-300 transition-colors">Clear</button>
        </div>
        <div class="text-xs text-slate-300 font-medium">{{ lastGeneratedStrategy.name }}</div>
        <div class="text-[10px] text-slate-400 mt-1 line-clamp-2">{{ lastGeneratedStrategy.description }}</div>
        <div class="flex gap-2 mt-2">
          <button 
            @click="regenerate" 
            class="w-full text-[10px] bg-slate-700 hover:bg-slate-600 text-white py-1 rounded transition-colors">
            Regenerate
          </button>
        </div>
      </div>
    </div>

    <div class="flex items-center gap-2 mt-4">
      <button 
        @click="parsePrompt" 
        :disabled="isGenerating"
        class="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer py-2 px-3 rounded-lg font-medium border border-slate-700 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed">
        <svg v-if="isGenerating" class="w-3.5 h-3.5 animate-spin" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <svg v-else class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"></path>
          <path stroke-linecap="round" stroke-linejoin="round" d="M18.75 15.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L12 9.75l2.846-.813a4.5 4.5 0 003.09-3.09L18.75 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L21.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09l-.813 2.846z"></path>
        </svg>
        <span>{{ isGenerating ? 'Generating...' : 'Generate & Activate Strategy' }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useLLMStrategy } from '../composables/useLLMStrategy'
import { useToast } from '../composables/useToast'

const { show: showToast } = useToast()
const { isGenerating, lastGeneratedStrategy, generateStrategy, clearLastGenerated } = useLLMStrategy()

const promptText = ref('')

const parsePrompt = async () => {
  if (!promptText.value.trim()) {
    showToast('Prompt is empty', 'Please type out your strategy instructions first.', 'error')
    return
  }

  await generateStrategy(promptText.value)
}

const regenerate = async () => {
  if (promptText.value.trim()) {
    // Clear preview first
    clearPreview()
    await generateStrategy(promptText.value)
  }
}

const clearPreview = () => {
  clearLastGenerated()
  promptText.value = ''
}
</script>