<template>
  <div class="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[320px]">
    <div class="bg-slate-950 px-4 py-2 flex items-center justify-between border-b border-slate-800">
      <span class="text-xs font-mono font-semibold text-slate-300 flex items-center gap-1.5">
        <span class="w-2 h-2 rounded bg-cyan-400"></span>
        Kraken CLI Terminal Bridge
      </span>
      <div class="flex items-center gap-3">
        <!-- Format Toggle -->
        <div class="flex items-center gap-2 text-xs">
          <span class="text-slate-500">Output:</span>
          <button 
            @click="outputFormat = 'json'" 
            :class="outputFormat === 'json' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500' : 'bg-slate-800 text-slate-400 border-slate-700'"
            class="px-2 py-0.5 rounded border text-xs font-mono transition-all"
          >
            JSON
          </button>
          <button 
            @click="outputFormat = 'table'" 
            :class="outputFormat === 'table' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500' : 'bg-slate-800 text-slate-400 border-slate-700'"
            class="px-2 py-0.5 rounded border text-xs font-mono transition-all"
          >
            TABLE
          </button>
        </div>
        <button class="text-xs cursor-pointer text-slate-500 hover:text-slate-300 font-mono" @click="clearTerminal">
          [Clear]
        </button>
      </div>
    </div>
    
    <div ref="terminalBody" class="p-3 bg-slate-950 font-mono text-xs text-slate-300 overflow-y-auto flex-grow space-y-2">
      <!-- Welcome message and help text -->
      <p class="text-slate-500">Welcome to Kraken-CLI interface.</p>
      <p class="text-slate-500">
        Run CLI commands here. Examples: 
        <button @click="injectCommand('paper balance')" class="text-cyan-400 underline decoration-dotted font-mono">paper balance</button> | 
        <button @click="injectCommand('ticker BTC/USD')" class="text-cyan-400 underline decoration-dotted font-mono">ticker BTC/USD</button> |
        <button @click="injectCommand('paper status')" class="text-cyan-400 underline decoration-dotted font-mono">paper status</button>
      </p>
      <p class="text-slate-500 text-xs mt-1">
        💡 Tip: Use <span class="text-cyan-400">paper reset</span> to reset your paper trading account
      </p>
      
      <!-- Command history display -->
      <div v-for="(entry, idx) in terminalHistory" :key="idx">
        <p class="text-white font-semibold" v-if="entry.type === 'command'">
          <span class="text-slate-500">kraken_node ~/</span> {{ entry.content }}
        </p>
        <pre v-if="entry.type === 'output'" class="bg-slate-900/40 p-2 rounded text-[11px] border border-slate-800/60 mt-1 font-mono overflow-x-auto whitespace-pre-wrap" :class="entry.outputClass">{{ entry.content }}</pre>
      </div>
      
      <!-- Input prompt line -->
      <p v-if="false" class="text-slate-300">kraken_node ~/ <span class="animate-pulse">_</span></p>
    </div>
    
    <form @submit.prevent="executeCommand" class="bg-slate-950 border-t border-slate-800 p-2 flex gap-1">
      <span class="text-slate-500 font-mono text-xs py-1.5 pl-2 select-none">$</span>
      <input 
        ref="terminalInput"
        v-model="currentCommand"
        type="text" 
        class="bg-transparent border-0 text-xs font-mono text-cyan-400 focus:outline-none focus:ring-0 flex-grow py-1.5 px-1" 
        placeholder="Type kraken command..." 
        autocomplete="off">
      <button type="submit" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer font-mono py-1 px-3 border border-slate-700 rounded transition-all">
        RUN
      </button>
    </form>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useToast } from '../composables/useToast'
import { krakenCliService } from '../services/krakenCli.service'

const { show: showToast } = useToast()
const terminalBody = ref(null)
const terminalInput = ref(null)
const currentCommand = ref('')
const terminalHistory = ref([])
const outputFormat = ref('json')

// Commands that should always use text output
const textOnlyCommands = ['help', '--help', '-h', '--version']

const scrollToBottom = async () => {
  await nextTick()
  if (terminalBody.value) {
    terminalBody.value.scrollTop = terminalBody.value.scrollHeight
  }
}

const executeCommand = async () => {
  const cmd = currentCommand.value.trim()
  if (!cmd) return

  // Add command to history
  terminalHistory.value.push({ type: 'command', content: cmd })
  const commandToExecute = currentCommand.value
  currentCommand.value = ''
  await scrollToBottom()

  // Force text format for help/version commands
  let format = outputFormat.value
  if (textOnlyCommands.includes(cmd)) {
    format = 'text'
  }

  try {
    const result = await krakenCliService.execute(commandToExecute, format)
    
    let outputText = ''
    let outputClass = 'text-emerald-400'
    
    if (result.output) {
      if (format === 'json') {
        outputText = JSON.stringify(result.output, null, 2)
      } else {
        // Handle text output
        if (typeof result.output === 'object' && result.output.text) {
          outputText = result.output.text
        } else if (typeof result.output === 'string') {
          outputText = result.output
        } else {
          outputText = JSON.stringify(result.output, null, 2)
        }
      }
    } else if (result.error) {
      outputText = `Error: ${result.error}`
      outputClass = 'text-rose-400'
    } else {
      outputText = 'Command executed successfully (no output)'
    }
    
    terminalHistory.value.push({ 
      type: 'output', 
      content: outputText, 
      outputClass 
    })
  } catch (error) {
    console.error('[Terminal] Command failed:', error)
    terminalHistory.value.push({ 
      type: 'output', 
      content: `Error: ${error.message}`, 
      outputClass: 'text-rose-400' 
    })
    showToast('Command Failed', error.message, 'error')
  }
  
  await scrollToBottom()
  terminalInput.value?.focus()
}

const injectCommand = (cmd) => {
  currentCommand.value = cmd
  terminalInput.value?.focus()
}

const clearTerminal = () => {
  terminalHistory.value = []
  showToast('Terminal Cleared', 'Command history has been cleared.', 'info')
}
</script>