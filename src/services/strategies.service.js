class StrategiesService {
  constructor() {
    this.strategies = []
  }
  
  async getStrategies() {
    return [...this.strategies]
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