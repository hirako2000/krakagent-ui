import { websocketService } from './websocket.service'

class StrategiesService {
  constructor() {
    this.strategies = []
  }
  
  async getStrategies() {
    // Fetch fresh list from server via WebSocket
    return new Promise((resolve) => {
      let unsubscribe = null
      
      const handler = (data) => {
        if (data.type === 'strategy_list') {
          if (unsubscribe) unsubscribe()
          this.strategies = data.strategies.map(name => ({ name }))
          resolve([...this.strategies])
        }
      }
      
      unsubscribe = websocketService.on('strategy_list', handler)
      websocketService.send({ type: 'list_strategies' })
      
      // Timeout after 5 seconds
      setTimeout(() => {
        if (unsubscribe) unsubscribe()
        resolve([...this.strategies])
      }, 5000)
    })
  }
  
  addStrategy(strategy) {
    this.strategies.push(strategy)
    window.dispatchEvent(new CustomEvent('strategy-added', { detail: strategy }))
  }
  
  updateStrategy(id, updates) {
    const index = this.strategies.findIndex(s => s.id === id)
    if (index > -1) {
      this.strategies[index] = { ...this.strategies[index], ...updates }
      window.dispatchEvent(new CustomEvent('strategy-updated', { detail: this.strategies[index] }))
    }
  }
  
  deleteStrategy(id) {
    this.strategies = this.strategies.filter(s => s.id !== id)
    window.dispatchEvent(new CustomEvent('strategy-deleted', { detail: { id } }))
  }
}

export const strategiesService = new StrategiesService()