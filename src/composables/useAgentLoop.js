import { ref, onUnmounted } from 'vue'
import { websocketService } from '../services/websocket.service'
import { useToast } from './useToast'

export function useAgentLoop() {
  const reasoningSteps = ref([])
  const activeStrategies = ref(new Set())
  const { show } = useToast()
  
  let unsubscribers = []
  
  const addReasoningStep = (eventType, eventData) => {
    // Skip step_start events
    if (eventType === 'step_start') return
    
    const step = {
      id: `${eventData.strategy || 'unknown'}-${eventData.timestamp || Date.now()}-${eventData.step_index || eventType}`,
      type: eventType,  // Preserve the type
      strategy: eventData.strategy,
      description: eventData.description,
      status: eventData.status,
      step_index: eventData.step_index,
      total_steps: eventData.total_steps,
      duration_ms: eventData.duration_ms,
      total_duration_ms: eventData.total_duration_ms,
      error: eventData.error,
      schedule: eventData.schedule,
      timestamp: eventData.timestamp ? new Date(eventData.timestamp).toLocaleTimeString() : new Date().toLocaleTimeString(),
      rawData: eventData,
      showDetails: false
    }
    
    reasoningSteps.value.unshift(step)
    
    // Keep only last 50 steps
    if (reasoningSteps.value.length > 50) {
      reasoningSteps.value.pop()
    }
  }
  
  const toggleDetails = (stepId) => {
    const step = reasoningSteps.value.find(s => s.id === stepId)
    if (step) {
      step.showDetails = !step.showDetails
    }
  }
  
  // Event handlers
  const handleStrategyStart = (data) => {
    activeStrategies.value.add(data.strategy)
    addReasoningStep('strategy_start', data)
    show('Strategy Started', `"${data.strategy}" is now running`, 'info')
  }
  
  const handleStepStart = (data) => {
    // Don't add to UI
  }
  
  const handleStepComplete = (data) => {
    addReasoningStep('step_complete', data)
    if (data.status === 'error') {
      show('Step Failed', `${data.description}: ${data.error}`, 'error')
    }
  }
  
  const handleStrategyComplete = (data) => {
    activeStrategies.value.delete(data.strategy)
    addReasoningStep('strategy_complete', data)
    if (data.status === 'success') {
      show('Strategy Complete', `"${data.strategy}" finished successfully`, 'success')
    }
  }
  
  // Register WebSocket event listeners
  const registerEventListeners = () => {
    const unsub1 = websocketService.on('strategy_start', handleStrategyStart)
    const unsub2 = websocketService.on('step_start', handleStepStart)
    const unsub3 = websocketService.on('step_complete', handleStepComplete)
    const unsub4 = websocketService.on('strategy_complete', handleStrategyComplete)
    
    unsubscribers = [unsub1, unsub2, unsub3, unsub4]
  }
  
  const triggerStrategy = async (strategyName) => {
    if (!websocketService.isConnected()) {
      show('Not Connected', 'WebSocket is not connected', 'error')
      return
    }
    
    websocketService.send({ type: 'trigger_strategy', name: strategyName })
    show('Strategy Triggered', `"${strategyName}" execution requested`, 'info')
  }
  
  const getActiveStrategies = () => {
    return Array.from(activeStrategies.value)
  }
  
  const clearSteps = () => {
    reasoningSteps.value = []
    show('Log Cleared', 'Reasoning thread cleared', 'info')
  }
  
  registerEventListeners()
  
  onUnmounted(() => {
    unsubscribers.forEach(unsub => {
      if (typeof unsub === 'function') unsub()
    })
  })
  
  return {
    reasoningSteps,
    activeStrategies: getActiveStrategies,
    triggerStrategy,
    clearSteps,
    toggleDetails
  }
}