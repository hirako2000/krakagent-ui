import { ref, onUnmounted } from 'vue'
import { websocketService } from '../services/websocket.service'
import { useToast } from './useToast'

export function useAgentLoop() {
  const reasoningSteps = ref([])
  const activeStrategies = ref(new Set())
  const executionHistory = ref([])
  const isLoadingHistory = ref(false)
  const { show } = useToast()

  let unsubscribers = []

  const addReasoningStep = (eventType, eventData) => {
    // Skip step_start events
    if (eventType === 'step_start') return

    const step = {
      id: `${eventData.strategy || 'unknown'}-${eventData.timestamp || Date.now()}-${eventData.step_index || eventType}`,
      type: eventType,
      strategy: eventData.strategy,
      description: eventData.description,
      outcome: eventData.outcome,  // ← Add this line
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

    if (reasoningSteps.value.length > 100) {
      reasoningSteps.value.pop()
    }
  }

  const toggleDetails = (stepId) => {
    const step = reasoningSteps.value.find(s => s.id === stepId)
    if (step) {
      step.showDetails = !step.showDetails
    }
  }

  const toggleHistoryDetails = (executionId) => {
    const execution = executionHistory.value.find(e => e.execution_id === executionId)
    if (execution) {
      execution.showDetails = !execution.showDetails
    }
  }

  const toggleEventDetails = (executionId, eventIndex) => {
    const execution = executionHistory.value.find(e => e.execution_id === executionId)
    if (execution && execution.events[eventIndex]) {
      execution.events[eventIndex].showDetails = !execution.events[eventIndex].showDetails
    }
  }

  const fetchAllExecutionHistory = async (limit = 50) => {
    console.log('[useAgentLoop] fetchAllExecutionHistory called')

    const strategies = await new Promise((resolve) => {
      let resolved = false
      let unsubscribe = null

      const handler = (data) => {
        if (!resolved && data.strategies) {
          resolved = true
          if (unsubscribe) unsubscribe()
          console.log('[useAgentLoop] Strategies received:', data.strategies)
          // Extract just the names from the strategy objects
          const strategyNames = (data.strategies || []).map(s => s.name || s)
          resolve(strategyNames)
        }
      }

      unsubscribe = websocketService.on('strategy_list', handler)
      websocketService.send({ type: 'list_strategies' })

      setTimeout(() => {
        if (!resolved) {
          resolved = true
          if (unsubscribe) unsubscribe()
          console.log('[useAgentLoop] Timeout, no strategies received')
          resolve([])
        }
      }, 5000)
    })

    console.log('[useAgentLoop] Found strategies:', strategies)

    if (strategies.length === 0) {
      return []
    }

    const allExecutions = []

    for (const strategyName of strategies) {
      // Skip invalid strategy names
      if (!strategyName || typeof strategyName !== 'string' || strategyName === '[object Object]') {
        console.warn('[useAgentLoop] Skipping invalid strategy name:', strategyName)
        continue
      }

      console.log(`[useAgentLoop] Fetching history for: ${strategyName}`)
      try {
        await fetchExecutionHistory(strategyName, limit)
        if (executionHistory.value && executionHistory.value.length > 0) {
          const executionsWithStrategy = executionHistory.value.map(exec => ({
            ...exec,
            strategy_name: strategyName
          }))
          allExecutions.push(...executionsWithStrategy)
        }
      } catch (error) {
        console.error(`[useAgentLoop] Failed to fetch history for ${strategyName}:`, error)
      }
    }

    console.log('[useAgentLoop] Total executions loaded:', allExecutions.length)
    return allExecutions
  }

  const fetchExecutionHistory = async (strategyName, limit = 50) => {
    console.log('[useAgentLoop] fetchExecutionHistory called for:', strategyName)

    if (!websocketService.isConnected) {
      console.log('[useAgentLoop] WebSocket not connected')
      show('Not Connected', 'WebSocket is not connected', 'error')
      return
    }

    isLoadingHistory.value = true

    return new Promise((resolve, reject) => {
      let resolved = false // Flag to prevent multiple resolves

      const handler = (data) => {
        if (resolved) return // Skip if already resolved

        console.log('[useAgentLoop] Handler called with data:', data)

        if (data.strategy_name === strategyName && data.executions) {
          resolved = true
          console.log('[useAgentLoop] Match found, resolving...')
          executionHistory.value = data.executions
          isLoadingHistory.value = false
          console.log('[useAgentLoop] Resolved with', executionHistory.value.length, 'executions')
          resolve(executionHistory.value)
        }
      }

      // Register handler (no unsubscribe needed since we use the flag)
      websocketService.on('execution_history', handler)

      // Send request
      websocketService.send({
        type: 'get_execution_history',
        strategy_name: strategyName,
        limit
      })

      // Timeout after 10 seconds
      setTimeout(() => {
        if (!resolved) {
          resolved = true
          isLoadingHistory.value = false
          reject(new Error('Request timeout'))
        }
      }, 10000)
    })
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
    if (data.outcome === 'error' || data.status === 'error') {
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
    toggleDetails,
    executionHistory,
    isLoadingHistory,
    fetchAllExecutionHistory,
    fetchExecutionHistory,
    toggleHistoryDetails,
    toggleEventDetails
  }
}