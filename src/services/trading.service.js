/**
 * Trading Service - Handles order execution
 * Interfaces with kraken-cli for order placement, cancellation, and management
 */

import { OrderType, OrderSide, ExecutionStatus } from '../types'
import { krakenCliService } from './krakenCli.service'
import { accountService } from './account.service'
import { marketDataService } from './marketData.service'
import { executionService } from './execution.service'

class TradingService {
  constructor() {
    this.orders = []
    this.orderCounter = 1000
    this.pendingOrders = new Map()
  }

  /**
   * Place a buy order
   * @param {string} pair - Trading pair
   * @param {number} volume - Order volume
   * @param {string} type - Order type (market/limit)
   * @param {number} price - Limit price (required for limit orders)
   * @returns {Promise<Object>}
   */
  async buy(pair, volume, type = OrderType.MARKET, price = null) {
    return this.placeOrder(pair, OrderSide.BUY, volume, type, price)
  }

  /**
   * Place a sell order
   * @param {string} pair - Trading pair
   * @param {number} volume - Order volume
   * @param {string} type - Order type (market/limit)
   * @param {number} price - Limit price (required for limit orders)
   * @returns {Promise<Object>}
   */
  async sell(pair, volume, type = OrderType.MARKET, price = null) {
    return this.placeOrder(pair, OrderSide.SELL, volume, type, price)
  }

  /**
   * Place an order
   * @param {string} pair - Trading pair
   * @param {string} side - 'buy' or 'sell'
   * @param {number} volume - Order volume
   * @param {string} type - Order type
   * @param {number} price - Limit price
   * @returns {Promise<Object>}
   */
  async placeOrder(pair, side, volume, type, price = null) {
    // Validate order parameters
    if (type === OrderType.LIMIT && !price) {
      throw new Error('Limit orders require a price parameter')
    }
    
    if (volume <= 0) {
      throw new Error('Volume must be greater than 0')
    }
    
    // Simulate network delay and order routing
    await new Promise(resolve => setTimeout(resolve, 200))
    
    const executionPrice = type === OrderType.MARKET 
      ? await this.getMarketPrice(pair)
      : price
    
    const orderId = `KB-${++this.orderCounter}-${Math.random().toString(36).substr(2, 3).toUpperCase()}`
    const timeFormatted = new Date().toTimeString().split(' ')[0]
    
    const order = {
      id: orderId,
      pair,
      side: side.toUpperCase(),
      type,
      volume,
      price: executionPrice,
      status: ExecutionStatus.EXECUTED,
      mode: krakenCliService.getMode(),
      timestamp: Date.now(),
      timeFormatted
    }
    
    // Update account balance
    await accountService.updateBalance(side, this.extractAsset(pair), volume, executionPrice, krakenCliService.getMode())
    
    // Store order
    this.orders.unshift(order)
    
    // Keep only last 100 orders
    if (this.orders.length > 100) this.orders.pop()
    
    // Add to execution ledger via service
    const ledgerEntry = {
      id: orderId,
      timestamp: timeFormatted,
      type: `${side.toUpperCase()} ${type.toUpperCase()}`,
      pair: pair,
      volume: `${volume} ${this.extractAsset(pair)}`,
      price: `$${executionPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      mode: krakenCliService.getMode().toUpperCase(),
      status: 'EXECUTED'
    }
    executionService.addTrade(ledgerEntry)
    
    // Dispatch event for UI updates
    window.dispatchEvent(new CustomEvent('order-executed', { detail: order }))
    
    return order
  }

  /**
   * Cancel an order
   * @param {string} orderId - Order ID
   * @returns {Promise<boolean>}
   */
  async cancelOrder(orderId) {
    await new Promise(resolve => setTimeout(resolve, 100))
    
    const order = this.orders.find(o => o.id === orderId)
    if (order && order.status === ExecutionStatus.PENDING) {
      order.status = ExecutionStatus.CANCELLED
      
      // Add cancellation to ledger
      const ledgerEntry = {
        id: orderId,
        timestamp: new Date().toTimeString().split(' ')[0],
        type: 'CANCELLED',
        pair: order.pair,
        volume: `${order.volume} ${this.extractAsset(order.pair)}`,
        price: `$${order.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
        mode: order.mode.toUpperCase(),
        status: 'CANCELLED'
      }
      executionService.addTrade(ledgerEntry)
      
      window.dispatchEvent(new CustomEvent('order-cancelled', { detail: order }))
      return true
    }
    return false
  }

  /**
   * Cancel all open orders
   * @returns {Promise<number>}
   */
  async cancelAllOrders() {
    await new Promise(resolve => setTimeout(resolve, 150))
    
    const openOrders = this.orders.filter(o => o.status === ExecutionStatus.PENDING)
    openOrders.forEach(order => {
      order.status = ExecutionStatus.CANCELLED
    })
    
    window.dispatchEvent(new CustomEvent('orders-cancelled', { detail: { count: openOrders.length } }))
    return openOrders.length
  }

  /**
   * Get all orders
   * @returns {Promise<Array>}
   */
  async getOrders() {
    await new Promise(resolve => setTimeout(resolve, 50))
    return [...this.orders]
  }

  /**
   * Get open orders
   * @returns {Promise<Array>}
   */
  async getOpenOrders() {
    await new Promise(resolve => setTimeout(resolve, 50))
    return this.orders.filter(o => o.status === ExecutionStatus.PENDING)
  }

  /**
   * Get current market price for a pair
   * @param {string} pair - Trading pair
   * @returns {Promise<number>}
   */
  async getMarketPrice(pair) {
    const ticker = await marketDataService.getTicker(pair)
    return ticker.last
  }

  /**
   * Extract base asset from pair
   * @param {string} pair - Trading pair
   * @returns {string}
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