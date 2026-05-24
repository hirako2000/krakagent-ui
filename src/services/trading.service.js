/**
 * Trading Service - Handles order execution
 * Uses WebSocket to send orders to kraken CLI (paper trading only)
 */

import { OrderSide, ExecutionStatus } from '../types'
import { krakenCliService } from './krakenCli.service'
import { accountService } from './account.service'
import { marketDataService } from './marketData.service'
import { websocketService } from './websocket.service'

class TradingService {
  constructor() {
    this.orders = []
    this.orderCounter = 1000
    this.setupWebSocketHandlers()
  }

  setupWebSocketHandlers() {
    // Listen for order updates from server
    websocketService.on('order_update', (data) => {
      const existingIndex = this.orders.findIndex(o => o.id === data.orderId)
      if (existingIndex >= 0) {
        this.orders[existingIndex] = { ...this.orders[existingIndex], ...data }
      } else {
        this.orders.unshift(data)
      }
      
      window.dispatchEvent(new CustomEvent('order-updated', { detail: data }))
    })
  }

  /**
   * Place a buy order
   */
  async buy(pair, volume, type = 'market', price = null) {
    return this.placeOrder(OrderSide.BUY, pair, volume, type, price)
  }

  /**
   * Place a sell order
   */
  async sell(pair, volume, type = 'market', price = null) {
    return this.placeOrder(OrderSide.SELL, pair, volume, type, price)
  }

  /**
   * Place an order via kraken CLI
   */
  async placeOrder(side, pair, volume, type = 'market', price = null) {
    if (volume <= 0) {
      throw new Error('Volume must be greater than 0')
    }
    
    if (type === 'limit' && !price) {
      throw new Error('Limit orders require a price parameter')
    }
    
    try {
      // Send order through kraken CLI service
      const result = await krakenCliService.placeOrder(side, pair, volume, type, price)
      
      const order = {
        id: result.order_id,
        pair,
        side: side.toUpperCase(),
        type: type.toUpperCase(),
        volume,
        price: result.price || price || 0,
        status: result.status || ExecutionStatus.EXECUTED,
        mode: krakenCliService.getMode(),
        timestamp: Date.now(),
        timeFormatted: new Date().toTimeString().split(' ')[0]
      }
      
      // Update account balance
      await accountService.refreshBalances()
      
      // Store order locally
      this.orders.unshift(order)
      if (this.orders.length > 100) this.orders.pop()
      
      // Dispatch event
      window.dispatchEvent(new CustomEvent('order-executed', { detail: order }))
      
      return order
    } catch (error) {
      console.error('[Trading] Order failed:', error)
      throw error
    }
  }

  /**
   * Get all orders
   */
  async getOrders() {
    return [...this.orders]
  }

  /**
   * Get open orders
   */
  async getOpenOrders() {
    return this.orders.filter(o => o.status === ExecutionStatus.PENDING)
  }

  /**
   * Get market price
   */
  async getMarketPrice(pair) {
    const ticker = await marketDataService.getTicker(pair)
    return ticker.last
  }

  /**
   * Extract base asset from pair
   */
  extractAsset(pair) {
    return pair.split('/')[0].replace('x', '')
  }

  /**
   * Clear all orders
   */
  clearOrders() {
    this.orders = []
    this.orderCounter = 1000
  }
}

export const tradingService = new TradingService()