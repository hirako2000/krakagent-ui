/**
 * Trading Service - Handles order execution
 * Now uses WebSocket to send orders to kraken CLI
 */

import { OrderType, OrderSide, ExecutionStatus } from '../types'
import { krakenCliService } from './krakenCli.service'
import { accountService } from './account.service'
import { marketDataService } from './marketData.service'
import { executionService } from './execution.service'
import { websocketService } from './websocket.service'

class TradingService {
  constructor() {
    this.orders = []
    this.orderCounter = 1000
    this.pendingOrders = new Map()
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
  async buy(pair, volume, type = OrderType.MARKET, price = null) {
    return this.placeOrder(pair, OrderSide.BUY, volume, type, price)
  }

  /**
   * Place a sell order
   */
  async sell(pair, volume, type = OrderType.MARKET, price = null) {
    return this.placeOrder(pair, OrderSide.SELL, volume, type, price)
  }

  /**
   * Place an order via kraken CLI
   */
  async placeOrder(pair, side, volume, type, price = null) {
    // Validate
    if (type === OrderType.LIMIT && !price) {
      throw new Error('Limit orders require a price parameter')
    }
    
    if (volume <= 0) {
      throw new Error('Volume must be greater than 0')
    }
    
    try {
      // Send order through kraken CLI service
      const result = await krakenCliService.placeOrder(side, pair, volume, type, price)
      
      const order = {
        id: result.order_id,
        pair,
        side: side.toUpperCase(),
        type,
        volume,
        price: result.price || price,
        status: result.status || ExecutionStatus.EXECUTED,
        mode: krakenCliService.getMode(),
        timestamp: Date.now(),
        timeFormatted: new Date().toTimeString().split(' ')[0]
      }
      
      // Update account balance
      await accountService.refreshBalances()
      
      // Store order
      this.orders.unshift(order)
      if (this.orders.length > 100) this.orders.pop()
      
      // Add to execution ledger
      const ledgerEntry = {
        id: order.id,
        timestamp: order.timeFormatted,
        type: `${side.toUpperCase()} ${type.toUpperCase()}`,
        pair,
        volume: `${volume} ${this.extractAsset(pair)}`,
        price: `$${order.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
        mode: order.mode.toUpperCase(),
        status: 'EXECUTED'
      }
      executionService.addTrade(ledgerEntry)
      
      // Dispatch event
      window.dispatchEvent(new CustomEvent('order-executed', { detail: order }))
      
      return order
    } catch (error) {
      console.error('[Trading] Order failed:', error)
      throw error
    }
  }

  /**
   * Cancel an order
   */
  async cancelOrder(orderId) {
    try {
      // Send cancel request via WebSocket
      const result = await new Promise((resolve, reject) => {
        const requestId = `cancel_${Date.now()}`
        
        const timeout = setTimeout(() => {
          reject(new Error('Cancel request timeout'))
        }, 10000)
        
        const handler = websocketService.on('order_cancelled', (data) => {
          if (data.orderId === orderId) {
            clearTimeout(timeout)
            handler() // Unsubscribe
            resolve(data)
          }
        })
        
        websocketService.send({
          type: 'cancel_order',
          orderId,
          requestId
        })
      })
      
      const order = this.orders.find(o => o.id === orderId)
      if (order && order.status === ExecutionStatus.PENDING) {
        order.status = ExecutionStatus.CANCELLED
        
        executionService.addTrade({
          id: orderId,
          timestamp: new Date().toTimeString().split(' ')[0],
          type: 'CANCELLED',
          pair: order.pair,
          volume: `${order.volume} ${this.extractAsset(order.pair)}`,
          price: `$${order.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
          mode: order.mode.toUpperCase(),
          status: 'CANCELLED'
        })
        
        window.dispatchEvent(new CustomEvent('order-cancelled', { detail: order }))
      }
      return true
    } catch (error) {
      console.error('[Trading] Cancel failed:', error)
      return false
    }
  }

  /**
   * Cancel all open orders
   */
  async cancelAllOrders() {
    const openOrders = this.orders.filter(o => o.status === ExecutionStatus.PENDING)
    const results = await Promise.all(openOrders.map(o => this.cancelOrder(o.id)))
    window.dispatchEvent(new CustomEvent('orders-cancelled', { detail: { count: results.filter(Boolean).length } }))
    return results.filter(Boolean).length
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
    this.pendingOrders.clear()
  }
}

export const tradingService = new TradingService()