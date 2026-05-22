import { ref, computed } from 'vue'
import { useToast } from './useToast'

export const TradingMode = {
  PAPER: 'paper',
  LIVE: 'live'
}

export function useTradingMode() {
  const mode = ref(TradingMode.PAPER)
  const { show } = useToast()
  
  const isPaper = computed(() => mode.value === TradingMode.PAPER)
  const isLive = computed(() => mode.value === TradingMode.LIVE)
  
  const setMode = (newMode) => {
    if (newMode === TradingMode.LIVE) {
      // Check if API keys are configured
      const hasApiKeys = localStorage.getItem('kraken_api_key') && localStorage.getItem('kraken_api_secret')
      
      if (!hasApiKeys) {
        show(
          'Live Mode Requires API Keys',
          'Please configure your API keys in Settings before enabling live trading.',
          'error'
        )
        return false
      }
      
      show(
        '⚠️ LIVE MODE ACTIVATED',
        'Real funds will be used. Please ensure your risk settings are configured correctly.',
        'info'
      )
    } else {
      show('Paper Mode Active', 'No real funds will be used. Safe for testing.', 'success')
    }
    
    mode.value = newMode
    return true
  }
  
  const toggleMode = () => {
    const newMode = mode.value === TradingMode.PAPER ? TradingMode.LIVE : TradingMode.PAPER
    return setMode(newMode)
  }
  
  return {
    mode,
    isPaper,
    isLive,
    setMode,
    toggleMode
  }
}