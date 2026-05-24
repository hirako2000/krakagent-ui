/**
 * Execution Service - Handles trade execution history and ledger
 * This service manages all trade records
 */

import { krakenCliService } from './krakenCli.service'

class ExecutionService {
  constructor() {
    this.trades = []
  }

  /**
   * Format a trade from kraken paper history format
   * @param {Object} trade - Raw trade from kraken paper history
   * @returns {Object} - Formatted trade for display
   */
  formatTrade(trade) {
    const pair = trade.pair
    const asset = pair.replace('USD', '').replace('XBT', 'BTC')
    
    // Parse and store the original date for sorting
    let parsedDate = null
    let displayDate = ''
    
    if (trade.time) {
      parsedDate = new Date(trade.time)
      // Format: "2024-01-15 14:30:45"
      const year = parsedDate.getFullYear()
      const month = String(parsedDate.getMonth() + 1).padStart(2, '0')
      const day = String(parsedDate.getDate()).padStart(2, '0')
      const hours = String(parsedDate.getHours()).padStart(2, '0')
      const minutes = String(parsedDate.getMinutes()).padStart(2, '0')
      const seconds = String(parsedDate.getSeconds()).padStart(2, '0')
      displayDate = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    } else {
      displayDate = new Date().toLocaleString()
      parsedDate = new Date()
    }
    
    return {
      id: trade.id || trade.order_id,
      timestamp: displayDate,
      rawDate: parsedDate, // Store for sorting
      type: trade.side === 'buy' ? 'BUY' : 'SELL',
      pair: pair,
      volume: `${trade.volume} ${asset}`,
      price: `$${trade.price?.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      mode: 'PAPER',
      status: trade.status?.toUpperCase() || 'EXECUTED'
    }
  }

  /**
   * Fetch trade history from kraken CLI via WebSocket
   * @returns {Promise<Array>}
   */
  async fetchTradeHistory() {
    try {
      console.log('[ExecutionService] Fetching trade history...')
      const result = await krakenCliService.execute('paper history')
      
      let historyData = result
      if (result.output) {
        historyData = result.output
      }
      
      console.log('[ExecutionService] Raw history:', historyData)
      
      if (historyData.trades && Array.isArray(historyData.trades)) {
        const formattedTrades = historyData.trades.map(trade => this.formatTrade(trade))
        // Sort by date descending (newest first)
        formattedTrades.sort((a, b) => {
          const dateA = a.rawDate || new Date(0)
          const dateB = b.rawDate || new Date(0)
          return dateB - dateA
        })
        return formattedTrades
      }
      
      return []
    } catch (error) {
      console.error('[ExecutionService] Failed to fetch trade history:', error)
      return []
    }
  }

  /**
   * Get all trades (fetches fresh from server)
   * @returns {Promise<Array>}
   */
  async getTrades() {
    this.trades = await this.fetchTradeHistory()
    return [...this.trades]
  }

  /**
   * Refresh trades (alias for getTrades)
   * @returns {Promise<Array>}
   */
  async refreshTrades() {
    return this.getTrades()
  }

  /**
   * Clear trades (just clears local cache, doesn't affect server)
   */
  clearTrades() {
    this.trades = []
    window.dispatchEvent(new CustomEvent('execution-trades-cleared', {}))
  }
}

export const executionService = new ExecutionService()