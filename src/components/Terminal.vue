<template>
  <div class="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[320px]">
    <div class="bg-slate-950 px-4 py-2 flex items-center justify-between border-b border-slate-800">
      <span class="text-xs font-mono font-semibold text-slate-300 flex items-center gap-1.5">
        <span class="w-2 h-2 rounded bg-cyan-400"></span>
        Kraken CLI Terminal Bridge
      </span>
      <button class="text-xs cursor-pointer text-slate-500 hover:text-slate-300 font-mono" @click="clearTerminal">
        [Clear]
      </button>
    </div>
    
    <div ref="terminalBody" class="p-3 bg-slate-950 font-mono text-xs text-slate-300 overflow-y-auto flex-grow space-y-2">
      <p class="text-slate-500">Welcome to Kraken-CLI mock interface.</p>
      <p class="text-slate-500">
        Run direct mock commands here. Examples: 
        <button @click="injectCommand('kraken paper balance')" class="text-cyan-400 underline decoration-dotted font-mono">kraken paper balance</button> or 
        <button @click="injectCommand('kraken ticker BTCUSD')" class="text-cyan-400 underline decoration-dotted font-mono">kraken ticker BTCUSD</button>
      </p>
      <div v-for="(entry, idx) in terminalHistory" :key="idx">
        <p class="text-white font-semibold" v-if="entry.type === 'command'">
          <span class="text-slate-500">kraken_node ~/</span> {{ entry.content }}
        </p>
        <pre v-if="entry.type === 'output'" class="bg-slate-900/40 p-2 rounded text-[11px] border border-slate-800/60 mt-1 font-mono" :class="entry.outputClass">{{ entry.content }}</pre>
      </div>
      <p class="text-slate-300">kraken_node ~/ <span class="animate-pulse">_</span></p>
    </div>
    
    <form @submit.prevent="executeCommand" class="bg-slate-950 border-t border-slate-850 p-2 flex gap-1">
      <span class="text-slate-500 font-mono text-xs py-1.5 pl-2 select-none">$</span>
      <input 
        ref="terminalInput"
        v-model="currentCommand"
        type="text" 
        class="bg-transparent border-0 text-xs font-mono text-cyan-400 focus:outline-none focus:ring-0 flex-grow py-1.5 px-1" 
        placeholder="Type kraken command..." 
        autocomplete="off">
      <button type="submit" class="bg-slate-850 hover:bg-slate-800 text-slate-300 text-xs cursor-pointer font-mono py-1 px-3 border border-slate-850 rounded">RUN</button>
    </form>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useToast } from '../composables/useToast'
import { marketDataService } from '../services/marketData.service'
import { tradingService } from '../services/trading.service'
import { accountService } from '../services/account.service'

const { show: showToast } = useToast()
const terminalBody = ref(null)
const terminalInput = ref(null)
const currentCommand = ref('')
const terminalHistory = ref([])

const scrollToBottom = async () => {
  await nextTick()
  if (terminalBody.value) {
    terminalBody.value.scrollTop = terminalBody.value.scrollHeight
  }
}

const executeCommand = async () => {
  const cmd = currentCommand.value.trim()
  if (!cmd) return

  terminalHistory.value.push({ type: 'command', content: cmd })
  currentCommand.value = ''
  await scrollToBottom()

  let output = ''
  let outputClass = 'text-emerald-400'

  if (cmd === 'kraken paper balance') {
    const balance = await accountService.getBalance('paper')
    output = JSON.stringify({
      currency: "USD",
      trading_balance: balance.USD.toFixed(2),
      margin_balance: "0.00",
      equity: balance.totalValue.toFixed(2),
      holding_assets: {
        BTC: balance.BTC?.toFixed(8) || "0.00000000",
        xAAPL: balance.xAAPL?.toFixed(2) || "0.00"
      }
    }, null, 2)
  } else if (cmd.startsWith('kraken ticker')) {
    const parts = cmd.split(' ')
    const pair = parts[2] || 'BTCUSD'
    const normalizedPair = pair.includes('/') ? pair : `${pair.slice(0, 3)}${pair.slice(3)}`
    const ticker = await marketDataService.getTicker(normalizedPair)
    output = JSON.stringify({
      pair: pair,
      ask: [ticker.ask.toFixed(2), "1", "1.000"],
      bid: [ticker.bid.toFixed(2), "1", "1.000"],
      last_trade: [ticker.last.toFixed(2), "0.05"]
    }, null, 2)
  } else if (cmd === 'help') {
    outputClass = 'text-slate-300'
    output = `Available mock CLI operations:
- kraken paper balance : View account balances.
- kraken ticker BTCUSD : Fetch current bid/ask depths.
- kraken orderbook BTCUSD : Return full buy/sell book.`
  } else if (cmd.startsWith('kraken order buy')) {
    const parts = cmd.split(' ')
    const pair = parts[3] || 'BTC/USD'
    const volume = parseFloat(parts[4]) || 0.01
    const order = await tradingService.buy(pair, volume)
    output = JSON.stringify({
      success: true,
      order_id: order.id,
      status: "executed",
      message: `Order placed successfully (${order.mode} mode)`
    }, null, 2)
    showToast('Order Executed', `${order.side} ${order.volume} ${order.pair} at $${order.price.toFixed(2)}`, 'success')
  } else if (cmd.startsWith('kraken order sell')) {
    const parts = cmd.split(' ')
    const pair = parts[3] || 'BTCUSD'
    const volume = parseFloat(parts[4]) || 0.01
    const order = await tradingService.sell(pair, volume)
    output = JSON.stringify({
      success: true,
      order_id: order.id,
      status: "executed",
      message: `Order placed successfully (${order.mode} mode)`
    }, null, 2)
    showToast('Order Executed', `${order.side} ${order.volume} ${order.pair} at $${order.price.toFixed(2)}`, 'success')
  } else {
    outputClass = 'text-rose-400'
    output = `Error: unknown command or arguments: "${cmd}". Type "help" to list available actions.`
  }

  terminalHistory.value.push({ type: 'output', content: output, outputClass })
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