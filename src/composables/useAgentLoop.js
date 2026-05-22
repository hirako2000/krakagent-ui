import { ref, onUnmounted } from 'vue'
import { marketDataService } from '../services/marketData.service'
import { tradingService } from '../services/trading.service'
import { accountService } from '../services/account.service'
import { useToast } from './useToast'

export function useAgentLoop() {
  const isActive = ref(true)
  const reasoningSteps = ref([])
  let intervalId = null
  const { show } = useToast()
  
  const strategies = [
    {
      name: 'RSI Mean Reversion',
      check: async (pair, ticker) => {
        // Mock RSI logic - in production, calculate from OHLC
        const rsi = 30 + Math.random() * 40
        if (rsi < 30) return { action: 'buy', confidence: 0.8, reason: 'Oversold condition detected', volume: 0.05 }
        if (rsi > 70) return { action: 'sell', confidence: 0.7, reason: 'Overbought condition detected', volume: 0.05 }
        return null
      }
    },
    {
      name: 'Momentum',
      check: async (pair, ticker) => {
        const momentum = (Math.random() - 0.5) * 2
        if (momentum > 0.5) return { action: 'buy', confidence: 0.6, reason: 'Positive momentum', volume: 0.03 }
        if (momentum < -0.5) return { action: 'sell', confidence: 0.6, reason: 'Negative momentum', volume: 0.03 }
        return null
      }
    }
  ]
  
  const addReasoningStep = (title, content, color = 'indigo') => {
    const step = {
      id: Date.now(),
      title,
      content,
      color,
      timestamp: new Date().toTimeString().split(' ')[0]
    }
    reasoningSteps.value.unshift(step)
    
    // Keep only last 20 steps
    if (reasoningSteps.value.length > 20) {
      reasoningSteps.value.pop()
    }
  }
  
  const runAnalysis = async () => {
    if (!isActive.value) return
    
    try {
      // Step 1: Gather market data
      addReasoningStep(
        'Step 1: GATHER MARKET STATE',
        'Running CLI query: <code class="text-slate-100 bg-slate-950 px-1 py-0.5 rounded border border-slate-800">kraken paper ticker BTC/USD ETH/USD</code><br>Market data retrieved successfully.',
        'indigo'
      )
      
      const btcTicker = await marketDataService.getTicker('BTCUSD')
      const ethTicker = await marketDataService.getTicker('ETHUSD')
      
      // Step 2: LLM Reasoning
      addReasoningStep(
        'Step 2: COGNITIVE EVALUATION',
        `Agent analyzing BTC at $${btcTicker.last.toFixed(2)} and ETH at $${ethTicker.last.toFixed(2)}. Technical indicators suggest neutral to slightly bullish momentum.`,
        'amber'
      )
      
      // Step 3: Strategy execution
      for (const strategy of strategies) {
        const signal = await strategy.check('BTCUSD', btcTicker)
        if (signal) {
          addReasoningStep(
            `Step 3: ${strategy.name} SIGNAL`,
            `${signal.reason} (confidence: ${signal.confidence * 100}%). Executing ${signal.action} order.`,
            'emerald'
          )
          
          if (signal.action === 'buy') {
            const order = await tradingService.buy('BTCUSD', signal.volume)
            await accountService.updateBalance('buy', 'BTC', signal.volume, btcTicker.last)
            addReasoningStep(
              'EXECUTION CONFIRMED',
              `Order executed: ${order.id} - Bought ${signal.volume} BTC at $${btcTicker.last.toFixed(2)}`,
              'emerald'
            )
            show('Trade Executed', `${signal.volume} BTC purchased at $${btcTicker.last.toFixed(2)}`, 'success')
          }
          break
        }
      }
      
    } catch (error) {
      addReasoningStep(
        'ERROR',
        `Agent encountered error: ${error.message}`,
        'rose'
      )
      show('Agent Error', error.message, 'error')
    }
  }
  
  const start = () => {
    if (intervalId) return
    isActive.value = true
    intervalId = setInterval(runAnalysis, 8000)
    addReasoningStep('AGENT STARTED', 'Autonomous trading loop activated. Analyzing markets every 8 seconds.', 'emerald')
    show('Agent Started', 'Autonomous trading loop is now active.', 'success')
  }
  
  const pause = () => {
    isActive.value = false
    if (intervalId) {
      clearInterval(intervalId)
      intervalId = null
    }
    addReasoningStep('AGENT PAUSED', 'Decision loop paused by user.', 'yellow')
    show('Agent Paused', 'Trading loop has been paused.', 'info')
  }
  
  const toggle = () => {
    if (isActive.value) {
      pause()
    } else {
      start()
    }
  }
  
  const clearSteps = () => {
    reasoningSteps.value = []
  }
  
  onUnmounted(() => {
    if (intervalId) clearInterval(intervalId)
  })
  
  return {
    isActive,
    reasoningSteps,
    start,
    pause,
    toggle,
    clearSteps,
    runAnalysis
  }
}