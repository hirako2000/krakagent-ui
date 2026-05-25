/**
 * Execution Service - Handles trade execution history and ledger
 * This service manages all trade records
 */

import { krakenCliService } from './krakenCli.service'

class ExecutionService {
  constructor() {
    this.trades = []
    this.openOrders = []
  }

  /**
   * Format a trade from kraken paper history format
   * @param {Object} trade - Raw trade from kraken paper history
   * @returns {Object} - Formatted trade for display
   */
  formatTrade(trade) {
    const pair = trade.pair
    const asset = pair.replace('USD', '').replace('XBT', 'BTC')
    
    let parsedDate = null
    let displayDate = ''
    
    if (trade.time) {
      parsedDate = new Date(trade.time)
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
      rawDate: parsedDate,
      type: trade.side === 'buy' ? 'BUY' : 'SELL',
      pair: pair,
      volume: `${trade.volume} ${asset}`,
      price: `$${trade.price?.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      mode: 'PAPER',
      status: trade.status?.toUpperCase() || 'EXECUTED'
    }
  }

  /**
   * Format an open order from kraken paper orders format
   * @param {Object} order - Raw open order from kraken paper orders
   * @returns {Object} - Formatted order for display
   */
  formatOpenOrder(order) {
    const pair = order.pair
    const asset = pair.replace('USD', '').replace('XBT', 'BTC')
    
    let displayDate = ''
    if (order.created_at) {
      const date = new Date(order.created_at)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      displayDate = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    }
    
    return {
      id: order.id,
      timestamp: displayDate,
      type: order.side === 'buy' ? 'BUY' : 'SELL',
      orderType: order.type?.toUpperCase() || 'LIMIT',
      pair: pair,
      volume: `${order.volume} ${asset}`,
      price: `$${order.price?.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      reserved: `${order.reserved_amount} ${order.reserved_asset}`,
      mode: 'PAPER',
      status: 'OPEN'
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
      
      if (historyData.trades && Array.isArray(historyData.trades)) {
        const formattedTrades = historyData.trades.map(trade => this.formatTrade(trade))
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
   * Fetch open orders from kraken CLI via WebSocket
   * @returns {Promise<Array>}
   */
  async fetchOpenOrders() {
    try {
      console.log('[ExecutionService] Fetching open orders...')
      const result = await krakenCliService.execute('paper orders')
      
      let ordersData = result
      if (result.output) {
        ordersData = result.output
      }
      
      if (ordersData.open_orders && Array.isArray(ordersData.open_orders)) {
        const formattedOrders = ordersData.open_orders.map(order => this.formatOpenOrder(order))
        return formattedOrders
      }
      
      return []
    } catch (error) {
      console.error('[ExecutionService] Failed to fetch open orders:', error)
      return []
    }
  }

  /**
   * Cancel an open order
   * @param {string} orderId - Order ID to cancel
   * @returns {Promise<boolean>}
   */
  async cancelOrder(orderId) {
    try {
      const result = await krakenCliService.execute(`paper cancel ${orderId}`)
      console.log('[ExecutionService] Cancel order result:', result)
      return true
    } catch (error) {
      console.error('[ExecutionService] Failed to cancel order:', error)
      throw error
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
   * Get open orders (fetches fresh from server)
   * @returns {Promise<Array>}
   */
  async getOpenOrders() {
    this.openOrders = await this.fetchOpenOrders()
    return [...this.openOrders]
  }

  /**
   * Refresh trades (alias for getTrades)
   * @returns {Promise<Array>}
   */
  async refreshTrades() {
    return this.getTrades()
  }

  /**
   * Refresh open orders
   * @returns {Promise<Array>}
   */
  async refreshOpenOrders() {
    return this.getOpenOrders()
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