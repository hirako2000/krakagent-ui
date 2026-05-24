/**
 * Market Data Service - Handles all market data operations
 */

import { websocketService } from './websocket.service'

class MarketDataService {
  constructor() {
    this.priceUpdateCallbacks = []
    this.wsConnected = false
    this.lastPrices = new Map()
    this.mockInterval = null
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
        const openPrice = parseFloat(tickerDataForPair.o?.[0]) || parseFloat(tickerDataForPair.open) || lastPrice
        const change24h = openPrice !== 0 ? ((lastPrice - openPrice) / openPrice) * 100 : 0

        const formattedData = {
          last: lastPrice,
          change24h: change24h,
          bid: parseFloat(tickerDataForPair.b?.[0]) || parseFloat(tickerDataForPair.bid) || 0,
          ask: parseFloat(tickerDataForPair.a?.[0]) || parseFloat(tickerDataForPair.ask) || 0,
          high: parseFloat(tickerDataForPair.h?.[0]) || parseFloat(tickerDataForPair.high) || 0,
          low: parseFloat(tickerDataForPair.l?.[0]) || parseFloat(tickerDataForPair.low) || 0,
          volume: parseFloat(tickerDataForPair.v?.[0]) || parseFloat(tickerDataForPair.volume) || 0,
          _timestamp: Date.now()
        }

        const displayPair = wsPair.replace('/', '')
        this.lastPrices.set(displayPair, formattedData)
        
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

  async getTicker(pair) {
    // Return cached price if available
    const cached = this.lastPrices.get(pair)
    if (cached?.last) {
      return cached
    }
    
    // Otherwise request it
    const usdIndex = pair.indexOf('USD')
    if (usdIndex === -1) {
      throw new Error(`Invalid pair format: ${pair}`)
    }
    const baseAsset = pair.slice(0, usdIndex)
    const wsPair = `${baseAsset}/${pair.slice(usdIndex)}`
    
    websocketService.send({ type: 'get_ticker', pair: wsPair })
    
    // Return whatever we have (might be null initially)
    return cached || { last: null, change24h: null, bid: null, ask: null, _timestamp: Date.now() }
  }

  subscribeToPrices(callback) {
    this.priceUpdateCallbacks.push(callback)
    return () => {
      const index = this.priceUpdateCallbacks.indexOf(callback)
      if (index > -1) this.priceUpdateCallbacks.splice(index, 1)
    }
  }

  isConnected() {
    return this.wsConnected
  }
}

export const marketDataService = new MarketDataService()