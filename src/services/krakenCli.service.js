/**
 * Kraken CLI Service - Interface layer for CLI commands
 * Now uses WebSocket to communicate with Rust backend
 */

import { TradingMode } from '../composables/useTradingMode'
import { websocketService } from './websocket.service'

class KrakenCliService {
  constructor() {
    this.mode = TradingMode.PAPER
    this.isConnected = false
    this.pendingCommands = new Map()
    this.connectionPromise = null
    this.setupWebSocketHandlers()
  }

  setupWebSocketHandlers() {
    // Listen for responses to specific commands
    websocketService.on('cli_response', (data) => {
      const { commandId, output, error } = data
      if (this.pendingCommands.has(commandId)) {
        const { resolve, reject } = this.pendingCommands.get(commandId)
        this.pendingCommands.delete(commandId)
        if (error) {
          reject(new Error(error))
        } else {
          resolve({
            success: true,
            output,
            mode: this.mode,
            timestamp: Date.now()
          })
        }
      }
    })

    // Listen for connection status
    websocketService.on('connected', () => {
      this.isConnected = true
      this.connectionPromise = null
      console.log('[KrakenCLI] Connected to backend')
    })

    websocketService.on('disconnected', () => {
      this.isConnected = false
      console.log('[KrakenCLI] Disconnected from backend')
    })
  }

  /**
   * Initialize connection to backend
   * Returns a promise that resolves when connection is established
   */
  async init() {
    // If already connected, return immediately
    if (this.isConnected && websocketService.isConnected) {
      return
    }

    // If connection is already in progress, wait for it
    if (this.connectionPromise) {
      return this.connectionPromise
    }

    // Start new connection
    this.connectionPromise = (async () => {
      try {
        if (!websocketService.isConnected) {
          await websocketService.connect()
        }
        this.isConnected = true
        console.log('[KrakenCLI] Initialized successfully')
      } catch (error) {
        this.isConnected = false
        this.connectionPromise = null
        throw error
      }
    })()

    return this.connectionPromise
  }

  /**
   * Execute any CLI command through WebSocket
   * @param {string} command - CLI command to execute
   * @param {string} format - Output format ('json' or 'table')
   * @returns {Promise<Object>} - Command output
   */
  async execute(command, format = 'json') {
    // Wait for connection to be established
    await this.init()

    // Double-check connection state
    if (!websocketService.isConnected || !this.isConnected) {
      throw new Error('WebSocket not connected. Please check if the server is running.')
    }

    const commandId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    return new Promise((resolve, reject) => {
      this.pendingCommands.set(commandId, { resolve, reject })

      // Timeout after 30 seconds
      const timeoutId = setTimeout(() => {
        if (this.pendingCommands.has(commandId)) {
          this.pendingCommands.delete(commandId)
          reject(new Error(`Command timeout: ${command}`))
        }
      }, 30000)

      try {
        websocketService.send({
          type: 'cli_command',
          commandId,
          command,
          format
        })
      } catch (error) {
        clearTimeout(timeoutId)
        this.pendingCommands.delete(commandId)
        reject(error)
      }
    })
  }

  /**
   * Get ticker data
   * @param {string} pair - Trading pair
   * @param {string} format - Output format
   * @returns {Promise<Object>}
   */
  async getTicker(pair, format = 'json') {
    return this.execute(`ticker ${pair}`, format)
  }

  /**
   * Get balance
   * @param {string} format - Output format
   * @returns {Promise<Object>}
   */
  async getBalance(format = 'json') {
    return this.execute(`paper balance`, format)
  }

  /**
   * Get account status/P&L
   * @param {string} format - Output format
   * @returns {Promise<Object>}
   */
  async getStatus(format = 'json') {
    return this.execute(`paper status`, format)
  }

  /**
   * Place a paper trading order (supports market and limit)
   * @param {string} side - 'buy' or 'sell'
   * @param {string} pair - Trading pair (e.g., 'BTC/USD')
   * @param {number} volume - Order volume
   * @param {string} type - 'market' or 'limit' (default: 'market')
   * @param {number} price - Limit price (required for limit orders)
   * @returns {Promise<Object>}
   */
  async placeOrder(side, pair, volume, type = 'market', price = null) {
    // Build the paper order command
    let command = `paper ${side} ${pair} ${volume}`
    
    if (type === 'limit') {
      if (!price) {
        throw new Error('Limit orders require a price parameter')
      }
      command += ` --type limit --price ${price}`
    } else {
      command += ` --type market`
    }

    const result = await this.execute(command)

    // Parse the response
    let output = result.output
    if (output && typeof output === 'object') {
      return {
        order_id: output.order_id || `PAPER-${Date.now()}`,
        status: output.status || 'executed',
        price: output.price || price || 0,
        ...output
      }
    }

    // Fallback
    return {
      order_id: `PAPER-${Date.now()}`,
      status: 'executed',
      price: price || 0,
      side: side,
      pair: pair,
      volume: volume,
      type: type
    }
  }

  /**
   * Reset paper account
   * @param {string} format - Output format
   * @returns {Promise<Object>}
   */
  async resetAccount(format = 'json') {
    return this.execute(`paper reset`, format)
  }

  /**
   * Set trading mode
   * @param {string} mode - 'paper' or 'live'
   */
  setMode(mode) {
    this.mode = mode
    console.log(`[CLI] Trading mode set to: ${mode}`)
  }

  /**
   * Get current trading mode
   * @returns {string}
   */
  getMode() {
    return this.mode
  }

  /**
   * Check CLI connection status
   * @returns {Promise<boolean>}
   */
  async healthCheck() {
    try {
      await this.execute('status', 'json')
      this.isConnected = true
      return true
    } catch (error) {
      this.isConnected = false
      return false
    }
  }
}

// Export singleton instance
export const krakenCliService = new KrakenCliService()

export default KrakenCliService