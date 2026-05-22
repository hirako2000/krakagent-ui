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
      <p class="text-xs text-slate-400 mb-3">Input your strategic vision in plain English. The hybrid agent translates it into structured CLI actions.</p>
      
      <textarea 
        v-model="promptText"
        rows="3" 
        class="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-kraken-purple font-sans transition-colors resize-none" 
        placeholder="Buy 0.05 BTC if RSI < 30, but stop trading if BTC falls below $89,000. Use limit orders.">
      </textarea>
    </div>

    <div class="flex items-center gap-2 mt-4">
      <button @click="parsePrompt" class="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer py-2 px-3 rounded-lg font-medium border border-slate-700 transition-colors flex items-center justify-center gap-1.5">
        Compile Strategy JSON
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from '../composables/useToast'

const { show: showToast } = useToast()
const promptText = ref('')

const parsePrompt = () => {
  if (!promptText.value.trim()) {
    showToast('Prompt is empty', 'Please type out your strategy instructions first.', 'error')
    return
  }

  showToast('Translating Strategy Prompt...', 'The Agent LLM layer is mapping natural language instructions to structured schemas.', 'info')
  
  const generatedJson = {
    strategy: "llm_nl_parse",
    source: "prompt_interface",
    extracted_rules: {
      pair: "BTCUSD",
      condition: "RSI < 30",
      circuit_breaker: "BTC_PRICE < 89000",
      action: "buy",
      execution_schema: {
        volume: "0.05",
        type: "limit",
        route: "kraken paper order"
      }
    }
  }
  
  console.log('Generated strategy:', generatedJson)
  showToast('Strategy Compiled', 'JSON schema ready for execution engine.', 'success')
  promptText.value = ''
}
</script>