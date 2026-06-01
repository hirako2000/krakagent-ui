/**
 * Market Data Service - Handles all market data operations
 */

import { websocketService } from './websocket.service'

class MarketDataService {
  constructor() {
    this.priceUpdateCallbacks = []
    this.wsConnected = false
    this.lastPrices = new Map()
    this.activeSubscriptions = new Set()
    this.pendingRequests = new Map()
  }

  setupWebSocketHandlers() {
    websocketService.on('ticker', (data) => {
      const { pair: wsPair, data: rawData } = data
      
      let tickerDataForPair = rawData
      if (rawData && rawData[wsPair]) {
        tickerDataForPair = rawData[wsPair]
      }
      
      if (tickerDataForPair) {
        const lastPrice = parseFloat(tickerDataForPair.c?.[0]) || parseFloat(tickerDataForPair.last) || 0
        
        // Handle both formats (with and without slash)
        let displayPair = wsPair
        if (displayPair.includes('/')) {
          displayPair = displayPair.replace('/', '')
        }
        
        // Fix double USD issues
        if (displayPair.endsWith('USDUSD')) {
          displayPair = displayPair.replace('USDUSD', 'USD')
        }
        
        const formattedData = {
          last: lastPrice,
          change24h: 0,
          bid: parseFloat(tickerDataForPair.b?.[0]) || parseFloat(tickerDataForPair.bid) || 0,
          ask: parseFloat(tickerDataForPair.a?.[0]) || parseFloat(tickerDataForPair.ask) || 0,
          high: parseFloat(tickerDataForPair.h?.[0]) || parseFloat(tickerDataForPair.high) || 0,
          low: parseFloat(tickerDataForPair.l?.[0]) || parseFloat(tickerDataForPair.low) || 0,
          volume: parseFloat(tickerDataForPair.v?.[0]) || parseFloat(tickerDataForPair.volume) || 0,
          _timestamp: Date.now()
        }

        this.lastPrices.set(displayPair, formattedData)
        
        // Resolve any pending get_ticker requests
        if (this.pendingRequests.has(displayPair)) {
          const { resolve } = this.pendingRequests.get(displayPair)
          this.pendingRequests.delete(displayPair)
          resolve(formattedData)
        }
        
        this.priceUpdateCallbacks.forEach(callback => {
          try {
            callback(displayPair, formattedData)
          } catch (e) {
            console.error('[MarketData] Callback error:', e)
          }
        })
      }
    })
  }

  async init() {
    console.log('[MarketData] Initializing...')
    this.setupWebSocketHandlers()
    await websocketService.connect()
    this.wsConnected = true
    console.log('[MarketData] WebSocket connected')
  }

  /**
   * Normalize a trading pair to WebSocket format
   * Examples:
   * - BTCUSD -> BTC/USD
   * - BTC/USD -> BTC/USD
   * - AUSDUSD -> A/USD (if A is a single letter)
   * - AAVEUSD -> AAVE/USD
   */
  normalizeToWebSocketPair(pair) {
    let normalized = pair.toUpperCase().trim()
    
    // Remove any existing slash first
    normalized = normalized.replace('/', '')
    
    // Handle double USD issue (e.g., AUSDUSD -> AUSD)
    if (normalized.endsWith('USDUSD')) {
      normalized = normalized.slice(0, -3) // Remove the extra USD
    }
    
    // Ensure it ends with USD
    if (!normalized.endsWith('USD')) {
      normalized = `${normalized}USD`
    }
    
    // Split into base and quote
    const quote = 'USD'
    const base = normalized.slice(0, -3)
    
    return `${base}/${quote}`
  }

  /**
   * Normalize to display format (e.g., BTCUSD)
   */
  normalizeToDisplayPair(pair) {
    let normalized = pair.toUpperCase().trim()
    normalized = normalized.replace('/', '')
    
    if (normalized.endsWith('USDUSD')) {
      normalized = normalized.slice(0, -3)
    }
    
    if (!normalized.endsWith('USD')) {
      normalized = `${normalized}USD`
    }
    
    return normalized
  }

  /**
   * Subscribe to real-time ticker updates for a specific pair
   */
  async subscribeToTicker(pair) {
    const displayPair = this.normalizeToDisplayPair(pair)
    const wsPair = this.normalizeToWebSocketPair(pair)
    
    if (this.activeSubscriptions.has(displayPair)) {
      console.log(`[MarketData] Already subscribed to ${displayPair}`)
      return
    }
    
    console.log(`[MarketData] Subscribing to ${displayPair} (${wsPair})`)
    
    websocketService.send({
      type: 'subscribe_ticker',
      pair: wsPair
    })
    
    this.activeSubscriptions.add(displayPair)
    
    // Return a promise that resolves when we get the first ticker
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Subscription timeout for ${displayPair}`))
      }, 10000)
      
      const unsubscribe = websocketService.on('ticker', (data) => {
        const receivedPair = data.pair?.replace('/', '')
        if (receivedPair === displayPair) {
          clearTimeout(timeout)
          unsubscribe()
          resolve()
        }
      })
    })
  }

  /**
   * Unsubscribe from real-time ticker updates
   */
  async unsubscribeFromTicker(pair) {
    const displayPair = this.normalizeToDisplayPair(pair)
    
    if (!this.activeSubscriptions.has(displayPair)) {
      return
    }
    
    const wsPair = this.normalizeToWebSocketPair(pair)
    console.log(`[MarketData] Unsubscribing from ${displayPair}`)
    
    websocketService.send({
      type: 'unsubscribe_ticker',
      pair: wsPair
    })
    
    this.activeSubscriptions.delete(displayPair)
  }

  /**
   * Subscribe to multiple tickers at once
   */
  async subscribeToTickers(pairs) {
    const results = []
    for (const pair of pairs) {
      try {
        await this.subscribeToTicker(pair)
        results.push({ pair, success: true })
      } catch (error) {
        console.error(`[MarketData] Failed to subscribe to ${pair}:`, error)
        results.push({ pair, success: false, error: error.message })
      }
    }
    return results
  }

  /**
   * Get current ticker data
   */
  async getTicker(pair) {
    const displayPair = this.normalizeToDisplayPair(pair)
    
    // Return cached price if available
    const cached = this.lastPrices.get(displayPair)
    if (cached?.last && cached.last > 0) {
      return cached
    }
    
    // Otherwise make a request
    const wsPair = this.normalizeToWebSocketPair(pair)
    
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(displayPair)
        reject(new Error(`Ticker request timeout for ${displayPair}`))
      }, 5000)
      
      this.pendingRequests.set(displayPair, { resolve, reject: (err) => {
        clearTimeout(timeout)
        reject(err)
      }})
      
      websocketService.send({ type: 'get_ticker', pair: wsPair })
    })
  }

  /**
   * Subscribe to price updates via callback
   */
  subscribeToPrices(callback) {
    this.priceUpdateCallbacks.push(callback)
    return () => {
      const index = this.priceUpdateCallbacks.indexOf(callback)
      if (index > -1) this.priceUpdateCallbacks.splice(index, 1)
    }
  }

  /**
   * Get all currently active subscriptions
   */
  getActiveSubscriptions() {
    return Array.from(this.activeSubscriptions)
  }

  isConnected() {
    return this.wsConnected
  }
}

export const marketDataService = new MarketDataService()