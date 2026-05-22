/**
 * Kraken CLI Service - Interface layer for CLI commands
 * This service will eventually execute real CLI commands via IPC
 * Currently returns mock data with the same structure
 */

import { TradingMode } from '../composables/useTradingMode'

class KrakenCliService {
  constructor() {
    this.baseUrl = import.meta.env.VITE_KRAKEN_API_URL || 'http://localhost:8080/api'
    this.mode = TradingMode.PAPER
    this.isConnected = true
    this.rateLimitRemaining = 150
    this.rateLimitReset = Date.now() + 60000
  }

  /**
   * Execute any CLI command
   * @param {string} command - CLI command to execute
   * @param {Object} params - Command parameters
   * @returns {Promise<Object>} - Command output
   */
  async execute(command, params = {}) {
    // Check rate limits
    if (this.rateLimitRemaining <= 0) {
      const waitTime = this.rateLimitReset - Date.now()
      if (waitTime > 0) {
        throw new Error(`Rate limit exceeded. Please wait ${Math.ceil(waitTime / 1000)} seconds.`)
      }
      this.rateLimitRemaining = 150
      this.rateLimitReset = Date.now() + 60000
    }

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 80))
    
    // Decrement rate limit counter
    this.rateLimitRemaining--
    
    console.log(`[CLI] Executing: kraken ${command}`, params)
    
    // Build the full command string for logging
    const fullCommand = this.buildCommand(command, params)
    
    // In production, this would be a real fetch to your backend
    // const response = await fetch(`${this.baseUrl}/execute`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ command: fullCommand, params })
    // })
    // return response.json()
    
    // Mock response based on command type
    const mockResponse = this.getMockResponse(command, params)
    
    return {
      success: true,
      command: fullCommand,
      output: mockResponse,
      mode: this.mode,
      timestamp: Date.now(),
      rateLimitRemaining: this.rateLimitRemaining
    }
  }

  /**
   * Execute a command and return raw output (for streaming)
   * @param {string} command - CLI command to execute
   * @param {Object} params - Command parameters
   * @returns {Promise<string>} - Raw command output
   */
  async executeRaw(command, params = {}) {
    const result = await this.execute(command, params)
    return JSON.stringify(result.output, null, 2)
  }

  /**
   * Execute multiple commands in parallel
   * @param {Array} commands - Array of {command, params} objects
   * @returns {Promise<Array>} - Array of results
   */
  async executeBatch(commands) {
    const results = await Promise.all(
      commands.map(cmd => this.execute(cmd.command, cmd.params))
    )
    return results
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
      await this.execute('status', {})
      this.isConnected = true
      return true
    } catch (error) {
      this.isConnected = false
      return false
    }
  }

  /**
   * Build CLI command string
   * @param {string} baseCommand - Base command (e.g., 'ticker', 'order')
   * @param {Object} options - Command options
   * @returns {string}
   */
  buildCommand(baseCommand, options = {}) {
    let cmd = this.mode === TradingMode.PAPER && baseCommand === 'order' 
      ? `paper ${baseCommand}` 
      : baseCommand
    
    if (options.pair) cmd += ` ${options.pair}`
    if (options.volume) cmd += ` ${options.volume}`
    if (options.type) cmd += ` --type ${options.type}`
    if (options.price) cmd += ` --price ${options.price}`
    if (options.assetClass) cmd += ` --asset-class ${options.assetClass}`
    if (options.side) cmd += ` ${options.side}`
    
    return cmd + ' -o json'
  }

  /**
   * Get mock response for different command types
   * @param {string} command - CLI command
   * @param {Object} params - Command parameters
   * @returns {Object}
   */
  getMockResponse(command, params = {}) {
    const mockResponses = {
      ticker: {
        pair: params.pair || 'BTCUSD',
        ask: [91250.00, "1", "1.000"],
        bid: [91245.50, "1", "1.000"],
        last: [91245.50, "0.05"],
        volume: [1245.32, "234.56"],
        timestamp: Date.now()
      },
      balance: {
        USD: "100000.00",
        BTC: "0.05000000",
        ETH: "1.25000000",
        xAAPL: "5.00000000",
        "total_value": "124532.45"
      },
      order: {
        order_id: `KB-${Math.floor(Math.random() * 9000 + 1000)}`,
        status: "executed",
        pair: params.pair,
        volume: params.volume,
        price: params.price || 91245.50,
        timestamp: Date.now()
      },
      status: {
        system_status: "online",
        timestamp: Date.now(),
        version: "1.0.0"
      },
      'open-orders': [],
      'closed-orders': [],
      positions: [],
      orderbook: {
        pair: params.pair || 'BTCUSD',
        bids: [[91245.00, "0.5"], [91240.00, "1.0"], [91235.00, "2.0"]],
        asks: [[91250.00, "0.3"], [91255.00, "0.8"], [91260.00, "1.5"]]
      },
      ohlc: {
        pair: params.pair || 'BTCUSD',
        candles: [
          [Date.now() - 3600000, "91200", "91300", "91100", "91250", "100.5"],
          [Date.now() - 1800000, "91250", "91400", "91200", "91300", "150.2"],
          [Date.now(), "91300", "91500", "91250", "91245.50", "200.1"]
        ]
      }
    }

    // Extract base command (remove 'paper ' prefix if present)
    let baseCommand = command
    if (baseCommand.startsWith('paper ')) {
      baseCommand = baseCommand.replace('paper ', '')
    }

    return mockResponses[baseCommand] || {
      message: `Command '${command}' executed successfully`,
      params,
      timestamp: Date.now()
    }
  }

  /**
   * Get current rate limit status
   * @returns {Object}
   */
  getRateLimitStatus() {
    return {
      remaining: this.rateLimitRemaining,
      reset: this.rateLimitReset,
      resetInMs: Math.max(0, this.rateLimitReset - Date.now()),
      limit: 150
    }
  }

  /**
   * Reset rate limits (useful for testing)
   */
  resetRateLimits() {
    this.rateLimitRemaining = 150
    this.rateLimitReset = Date.now() + 60000
  }

  /**
   * Execute a WebSocket command (for streaming)
   * @param {string} command - WebSocket command
   * @param {Object} params - Command parameters
   * @param {Function} onMessage - Callback for each message
   * @returns {Function} - Unsubscribe function
   */
  subscribeWebSocket(command, params, onMessage) {
    console.log(`[CLI WS] Subscribing to: ${command}`, params)
    
    // Simulate WebSocket connection
    const intervalId = setInterval(() => {
      const mockData = {
        type: command,
        data: this.getMockResponse(command, params),
        timestamp: Date.now()
      }
      onMessage(mockData)
    }, 3000)
    
    // Return unsubscribe function
    return () => {
      clearInterval(intervalId)
      console.log(`[CLI WS] Unsubscribed from: ${command}`)
    }
  }
}

// Export singleton instance
export const krakenCliService = new KrakenCliService()

// Export class for testing
export default KrakenCliService