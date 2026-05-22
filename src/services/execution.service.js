/**
 * Execution Service - Handles trade execution history and ledger
 * This service manages all trade records and dispatches events
 */

class ExecutionService {
  constructor() {
    this.trades = []
    this.listeners = []
    this.initializeSampleData()
  }

  initializeSampleData() {
    // Sample data to show the ledger works - this will be replaced by real data from trading service
    this.trades = [
      {
        id: 'KB-8231-XF',
        timestamp: '06:10:04',
        type: 'BUY LIMIT',
        pair: 'BTCUSD',
        volume: '0.0500 BTC',
        price: '$91,240.00',
        mode: 'PAPER',
        status: 'EXECUTED'
      },
      {
        id: 'KB-8219-YA',
        timestamp: '06:05:12',
        type: 'BUY LIMIT',
        pair: 'xAAPL/USD',
        volume: '5.0000 xAAPL',
        price: '$185.00',
        mode: 'PAPER',
        status: 'EXECUTED'
      }
    ]
  }

  /**
   * Get all trades
   * @returns {Promise<Array>}
   */
  async getTrades() {
    await new Promise(resolve => setTimeout(resolve, 50))
    return [...this.trades]
  }

  /**
   * Add a new trade to the ledger
   * @param {Object} trade - Trade object
   */
  addTrade(trade) {
    this.trades.unshift(trade)
    
    // Keep only last 50 trades
    if (this.trades.length > 50) {
      this.trades.pop()
    }
    
    // Dispatch event for UI updates
    window.dispatchEvent(new CustomEvent('execution-trade-added', { detail: trade }))
    
    // Notify listeners
    this.listeners.forEach(listener => listener(trade))
  }

  /**
   * Clear all trades
   */
  async clearTrades() {
    await new Promise(resolve => setTimeout(resolve, 100))
    this.trades = []
    window.dispatchEvent(new CustomEvent('execution-trades-cleared', {}))
  }

  /**
   * Subscribe to trade events
   * @param {Function} callback - Callback function
   * @returns {Function} - Unsubscribe function
   */
  subscribe(callback) {
    this.listeners.push(callback)
    return () => {
      const index = this.listeners.indexOf(callback)
      if (index > -1) this.listeners.splice(index, 1)
    }
  }
}

export const executionService = new ExecutionService()