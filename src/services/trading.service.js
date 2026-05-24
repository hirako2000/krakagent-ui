/**
 * Trading Service - Handles order execution and asset management
 * Uses WebSocket to send orders to kraken CLI (paper trading only)
 */

import { OrderSide, ExecutionStatus } from '../types'
import { krakenCliService } from './krakenCli.service'
import { accountService } from './account.service'
import { marketDataService } from './marketData.service'
import { websocketService } from './websocket.service'

const ASSETS_CACHE_KEY = 'kraken_assets_cache'
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24 hours

class TradingService {
  constructor() {
    this.orders = []
    this.orderCounter = 1000
    this.assets = []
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
 * Fetch assets from server or cache
 * @returns {Promise<Array>} - List of asset symbols
 */
async getAssets() {
  // Check cache first
  const cached = localStorage.getItem(ASSETS_CACHE_KEY)
  if (cached) {
    try {
      const { assets, timestamp } = JSON.parse(cached)
      const age = Date.now() - timestamp
      if (age < CACHE_DURATION) {
        console.log('[Trading] Using cached assets:', assets.length)
        this.assets = assets
        return assets
      }
    } catch (e) {
      console.warn('[Trading] Failed to parse cached assets:', e)
    }
  }
  
  // Fetch from server
  try {
    console.log('[Trading] Fetching assets from server...')
    const result = await krakenCliService.execute('assets')
    
    let assetsData = result
    if (result.output) {
      assetsData = result.output
    }
    
    console.log('[Trading] Raw assets data keys:', Object.keys(assetsData).slice(0, 20))
    
    // Map of Kraken symbols to display symbols
    const symbolMap = {
      'XBT': 'BTC',
      'XXBT': 'BTC',
      'XETH': 'ETH',
      'XXRP': 'XRP',
      'XLTC': 'LTC',
      'XLM': 'XLM',
      'XSOL': 'SOL',
      'SOL': 'SOL',
      'ETH': 'ETH'
    }
    
    // Define priority assets (always first) - use display names
    const priorityAssets = ['BTC', 'ETH', 'SOL']
    
    // Collect valid assets
    const assetSet = new Set()
    
    // First, manually add priority assets
    assetSet.add('BTC')
    assetSet.add('ETH')
    assetSet.add('SOL')
    
    for (const [symbol, info] of Object.entries(assetsData)) {
      // Only include enabled assets
      if (info.status !== 'enabled') continue
      
      // Skip if symbol contains a dot (e.g., DOT.c, DOT.meu)
      if (symbol.includes('.')) continue
      
      // Also check altname for dots
      const altname = info.altname || symbol
      if (altname.includes('.')) continue
      
      // Skip common fiat currencies and stablecoins
      const skipList = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'USDT', 'USDC', 'DAI', 'BUSD', 'TUSD', 'ZUSD', 'KUSD']
      if (skipList.includes(symbol)) continue
      if (skipList.includes(altname)) continue
      
      // Map the symbol to display name
      let displaySymbol = symbolMap[symbol] || symbol
      
      // Also try mapping altname
      if (symbolMap[altname]) {
        displaySymbol = symbolMap[altname]
      }
      
      // Remove X prefix if present
      if (displaySymbol.startsWith('X') && displaySymbol.length > 1 && displaySymbol !== 'XBT') {
        displaySymbol = displaySymbol.substring(1)
      }
      
      // Keep assets that are typical crypto (uppercase, 2-6 chars)
      if (displaySymbol.length >= 2 && displaySymbol.length <= 6 && /^[A-Z]+$/.test(displaySymbol)) {
        // Skip if it looks like a fiat currency
        if (!skipList.includes(displaySymbol)) {
          assetSet.add(displaySymbol)
        }
      }
    }
    
    // Convert to array
    let assets = Array.from(assetSet)
    
    // Remove duplicates
    const uniqueAssets = [...new Set(assets)]
    
    // Filter out unwanted assets
    const filteredAssets = uniqueAssets.filter(asset => {
      // Keep priority assets
      if (priorityAssets.includes(asset)) return true
      // Filter out very short or very long symbols
      if (asset.length < 2 || asset.length > 6) return false
      // Filter out numbers
      if (/[0-9]/.test(asset)) return false
      return true
    })
    
    // Sort: priority first, then alphabetically
    filteredAssets.sort((a, b) => {
      const aIsPriority = priorityAssets.includes(a)
      const bIsPriority = priorityAssets.includes(b)
      
      if (aIsPriority && !bIsPriority) return -1
      if (!aIsPriority && bIsPriority) return 1
      
      if (aIsPriority && bIsPriority) {
        return priorityAssets.indexOf(a) - priorityAssets.indexOf(b)
      }
      
      return a.localeCompare(b)
    })
    
    // Ensure priority assets are at the very beginning
    const orderedAssets = [...priorityAssets.filter(p => filteredAssets.includes(p)), ...filteredAssets.filter(a => !priorityAssets.includes(a))]
    
    console.log('[Trading] Final assets:', orderedAssets.slice(0, 20))
    
    // Cache the result
    localStorage.setItem(ASSETS_CACHE_KEY, JSON.stringify({
      assets: orderedAssets,
      timestamp: Date.now()
    }))
    
    this.assets = orderedAssets
    return orderedAssets
  } catch (error) {
    console.error('[Trading] Failed to fetch assets:', error)
    // Return cached even if expired rather than failing
    if (cached) {
      const { assets } = JSON.parse(cached)
      return assets
    }
    // Fallback to basic assets
    return ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOT', 'LINK', 'MATIC']
  }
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