/**
 * Market Data Service - Handles all market data operations
 */

import { AssetClass } from '../types'
import { websocketService } from './websocket.service'

export const SUPPORTED_ASSETS = [
  { pair: 'BTCUSD', symbol: '₿', type: 'Crypto Asset', iconBg: 'bg-amber-500/10 text-amber-500 border border-amber-500/25' },
  { pair: 'ETHUSD', symbol: 'Ξ', type: 'Crypto Asset', iconBg: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/25' },
  { pair: 'SOLUSD', symbol: '◎', type: 'Crypto Asset', iconBg: 'bg-purple-500/10 text-purple-400 border border-purple-500/25' }
]

// Map between WebSocket format (BTC/USD) and display format (BTCUSD)
const WS_TO_DISPLAY = {
  'BTC/USD': 'BTCUSD',
  'ETH/USD': 'ETHUSD',
  'SOL/USD': 'SOLUSD'
}

const DISPLAY_TO_WS = {
  'BTCUSD': 'BTC/USD',
  'ETHUSD': 'ETH/USD',
  'SOLUSD': 'SOL/USD'
}

class MarketDataService {
  constructor() {
    this.priceUpdateCallbacks = []
    this.wsConnected = false
    this.lastPrices = new Map()
    this.mockInterval = null

    // Initialize last prices from SUPPORTED_ASSETS
    SUPPORTED_ASSETS.forEach(asset => {
      this.lastPrices.set(asset.pair, null)
    })
  }

  setupWebSocketHandlers() {
    // Map from WebSocket format (BTC/USD) to display format (BTCUSD)
    const WS_TO_DISPLAY = {
      'BTC/USD': 'BTCUSD',
      'ETH/USD': 'ETHUSD',
      'SOL/USD': 'SOLUSD'
    }

    // Listen for ticker updates from server
    websocketService.on('ticker', (data) => {
      //console.log('[MarketData] Received ticker update:', data)
      // The data comes as { pair: "BTC/USD", data: {...} }
      const { pair: wsPair, data: rawData } = data

      // Extract the actual ticker data for the pair
      const tickerDataForPair = rawData[wsPair]

      if (tickerDataForPair) {
        // Parse Kraken ticker format:
        // a = ask, b = bid, c = last price, v = volume, p = volume weighted average, etc.
        const lastPrice = parseFloat(tickerDataForPair.c[0])
        const change24h = ((lastPrice - parseFloat(tickerDataForPair.o)) / parseFloat(tickerDataForPair.o)) * 100

        const formattedData = {
          last: lastPrice,
          change24h: change24h,
          bid: parseFloat(tickerDataForPair.b[0]),
          ask: parseFloat(tickerDataForPair.a[0]),
          high: parseFloat(tickerDataForPair.h[0]),
          low: parseFloat(tickerDataForPair.l[0]),
          volume: parseFloat(tickerDataForPair.v[0])
        }

        // Convert to display format (BTC/USD -> BTCUSD)
        const displayPair = WS_TO_DISPLAY[wsPair]

        if (displayPair && this.isSupportedPair(displayPair)) {
          this.lastPrices.set(displayPair, formattedData)
          // Notify subscribers with displayPair and formattedData
          this.priceUpdateCallbacks.forEach(callback => {
            try {
              callback(displayPair, formattedData)
            } catch (e) {
              console.error('[MarketData] Callback error:', e)
            }
          })
        }
      }
    })
  }

  /**
   * Check if a pair is supported
   */
  isSupportedPair(pair) {
    return SUPPORTED_ASSETS.some(asset => asset.pair === pair)
  }

  /**
   * Get all supported assets
   */
  getSupportedAssets() {
    return [...SUPPORTED_ASSETS]
  }

  /**
   * Initialize WebSocket connection
   */
  async init() {
    console.log('[MarketData] Initializing...')

    // Setup handlers before connecting
    this.setupWebSocketHandlers()

    try {
      await websocketService.connect()
      this.wsConnected = true
      console.log('[MarketData] WebSocket connected')

      // Request initial tickers for all supported pairs (using WebSocket format)
      for (const asset of SUPPORTED_ASSETS) {
        const wsPair = DISPLAY_TO_WS[asset.pair]
        websocketService.send({ type: 'get_ticker', pair: wsPair })
      }
    } catch (error) {
      console.warn('[MarketData] WebSocket connection failed, using mock data:', error)
      this.wsConnected = false
      // Start mock simulation as fallback
      this.startMockSimulation()
    }
  }

  /**
   * Start mock price simulation (fallback when WebSocket fails)
   */
  startMockSimulation() {
    if (this.mockInterval) return

    this.mockInterval = setInterval(() => {
      SUPPORTED_ASSETS.forEach(asset => {
        const last = this.lastPrices.get(asset.pair)?.last || 50000
        const delta = (Math.random() - 0.5) * 100
        const newPrice = Math.max(0.01, last + delta)
        const change = (Math.random() - 0.5) * 5

        const mockData = {
          last: newPrice,
          change24h: change,
          bid: newPrice - (newPrice * 0.0005),
          ask: newPrice + (newPrice * 0.0005)
        }

        this.lastPrices.set(asset.pair, mockData)
        this.priceUpdateCallbacks.forEach(cb => cb(asset.pair, mockData))
      })
    }, 2000)
  }

  /**
   * Get ticker for a specific pair
   */
  async getTicker(pair) {
    console.debug('[MarketData] getTicker called for:', pair)

    if (!this.isSupportedPair(pair)) {
      throw new Error(`Pair ${pair} is not supported`)
    }

    // If WebSocket is connected, request fresh data
    if (this.wsConnected) {
      try {
        console.debug('[MarketData] Requesting ticker via WebSocket for:', pair)
        const wsPair = DISPLAY_TO_WS[pair]
        websocketService.send({ type: 'get_ticker', pair: wsPair })

        // Wait a bit for response, then return last known
        await new Promise(resolve => setTimeout(resolve, 500))

        const lastPrice = this.lastPrices.get(pair)
        if (lastPrice) {
          console.debug('[MarketData] Returning last known price for:', pair, lastPrice)
          return lastPrice
        }
      } catch (error) {
        console.warn(`[MarketData] Failed to get ticker for ${pair}:`, error)
      }
    }

    // Return last known price or mock
    const lastPrice = this.lastPrices.get(pair)
    if (lastPrice) {
      console.log('[MarketData] Returning last known price (fallback):', pair, lastPrice)
      return lastPrice
    }

    // Fallback 
    return {
      last: null,
      change24h: null,
      bid: null,
      ask: null,
      timestamp: Date.now()
    }

  }

  /**
   * Get multiple tickers
   */
  async getTickers(pairs) {
    const results = {}
    for (const pair of pairs) {
      if (this.isSupportedPair(pair)) {
        results[pair] = await this.getTicker(pair)
      }
    }
    return results
  }

  /**
   * Get all supported tickers
   */
  async getAllTickers() {
    const pairs = SUPPORTED_ASSETS.map(asset => asset.pair)
    return this.getTickers(pairs)
  }

  /**
   * Subscribe to real-time price updates
   */
  subscribeToPrices(callback) {
    this.priceUpdateCallbacks.push(callback)
    console.log('[MarketData] Subscriber added, total:', this.priceUpdateCallbacks.length)

    // Return unsubscribe function
    return () => {
      const index = this.priceUpdateCallbacks.indexOf(callback)
      if (index > -1) this.priceUpdateCallbacks.splice(index, 1)
    }
  }

  /**
   * Get current connection status
   */
  isConnected() {
    return this.wsConnected
  }
}

export const marketDataService = new MarketDataService()