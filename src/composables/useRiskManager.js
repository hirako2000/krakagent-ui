import { ref, computed } from 'vue'
import { useToast } from './useToast'

export function useRiskManager() {
  const maxPositionSize = ref(0.10) // BTC
  const maxDrawdown = ref(5) // Percentage
  const circuitBreakerEnabled = ref(true)
  const backoffStrategy = ref('smart') // 'smart' or 'fail_fast'
  const { show } = useToast()
  
  const formattedPositionSize = computed(() => `${maxPositionSize.value} BTC`)
  const formattedDrawdown = computed(() => `${maxDrawdown.value}%`)
  
  const updatePositionSize = (value) => {
    maxPositionSize.value = parseFloat(value)
    show('Risk Setting Updated', `Max position size set to ${maxPositionSize.value} BTC`, 'info')
  }
  
  const updateDrawdown = (value) => {
    maxDrawdown.value = parseInt(value)
    show('Risk Setting Updated', `Max drawdown limit set to ${maxDrawdown.value}%`, 'info')
  }
  
  const validateTrade = (volume, pair, currentDrawdown) => {
    if (!circuitBreakerEnabled.value) return { valid: true }
    
    if (volume > maxPositionSize.value) {
      return { 
        valid: false, 
        reason: `Position size exceeds limit of ${maxPositionSize.value} BTC` 
      }
    }
    
    if (currentDrawdown > maxDrawdown.value) {
      return { 
        valid: false, 
        reason: `Drawdown limit reached (${currentDrawdown}% > ${maxDrawdown.value}%)` 
      }
    }
    
    return { valid: true }
  }
  
  const setBackoffStrategy = (strategy) => {
    backoffStrategy.value = strategy
    show('Strategy Updated', `Rate limit strategy set to ${strategy === 'smart' ? 'Smart Backoff' : 'Fail Fast'}`, 'info')
  }
  
  return {
    maxPositionSize,
    maxDrawdown,
    circuitBreakerEnabled,
    backoffStrategy,
    formattedPositionSize,
    formattedDrawdown,
    updatePositionSize,
    updateDrawdown,
    validateTrade,
    setBackoffStrategy
  }
}