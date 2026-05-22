/**
 * WebSocket Service - Handles real-time communication with the Rust server
 */

class WebSocketService {
  constructor() {
    this.ws = null
    this.isConnected = false
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.messageHandlers = new Map()
    this.eventHandlers = new Map() // For typed event subscription
    this.pendingRequests = new Map()
  }

  /**
   * Connect to WebSocket server
   * @returns {Promise<void>}
   */
  connect() {
    console.log('[WebSocket] Attempting to connect to ws://localhost:8080')

    return new Promise((resolve, reject) => {
      this.ws = new WebSocket('ws://localhost:8080')

      this.ws.onopen = () => {
        console.log('[WebSocket] ✅ Connected to server')
        this.isConnected = true
        this.reconnectAttempts = 0
        resolve()
      }

      this.ws.onmessage = (event) => {
        console.debug('[WebSocket] Raw message received:', event.data) // Add this line
        try {
          const data = JSON.parse(event.data)
          this.handleMessage(data)
        } catch (e) {
          console.error('[WebSocket] Failed to parse message:', e)
        }
      }

      this.ws.onerror = (error) => {
        console.error('[WebSocket] ❌ Error:', error)
        this.isConnected = false
        reject(error)
      }

      this.ws.onclose = (event) => {
        console.log(`[WebSocket] Disconnected (code: ${event.code})`)
        this.isConnected = false
        this.attemptReconnect()
      }
    })
  }

  /**
   * Attempt to reconnect with exponential backoff
   */
  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      const delay = 2000 * Math.pow(2, this.reconnectAttempts - 1)
      console.log(`[WebSocket] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
      setTimeout(() => this.connect(), delay)
    } else {
      console.error('[WebSocket] Max reconnection attempts reached')
    }
  }

  /**
   * Handle incoming messages and route to registered handlers
   * @param {Object} data - Parsed message data
   */
  handleMessage(data) {
    console.debug('[WebSocket] handleMessage called with data:', data)
    const { type, ...rest } = data
    console.debug('[WebSocket] Extracted type:', type, 'rest:', rest)

    // Handle request/response pattern for pending requests
    if (type === 'response' && rest.requestId && this.pendingRequests.has(rest.requestId)) {
      const { resolve, reject } = this.pendingRequests.get(rest.requestId)
      this.pendingRequests.delete(rest.requestId)
      if (rest.error) {
        reject(new Error(rest.error))
      } else {
        resolve(rest.data)
      }
      return
    }

    // Emit to typed event handlers (new pattern for strategy events)
    if (this.eventHandlers.has(type)) {
      this.eventHandlers.get(type).forEach(handler => {
        try {
          handler(rest)
        } catch (e) {
          console.error(`[WebSocket] Error in event handler for "${type}":`, e)
        }
      })
    }

    // Dispatch to legacy message handlers (backward compatibility)
    if (this.messageHandlers.has(type)) {
      this.messageHandlers.get(type).forEach(handler => handler(rest))
    }

    // Also dispatch to wildcard handlers
    if (this.eventHandlers.has('*')) {
      this.eventHandlers.get('*').forEach(handler => {
        try {
          handler(data)
        } catch (e) {
          console.error('[WebSocket] Error in wildcard handler:', e)
        }
      })
    }
  }

  /**
   * Register a handler for specific event types (new pattern)
   * @param {string|string[]} types - Event type(s) to listen for
   * @param {Function} handler - Callback function
   * @returns {Function} - Unsubscribe function
   */
  on(types, handler) {
    const typeArray = Array.isArray(types) ? types : [types]
    typeArray.forEach(type => {
      if (!this.eventHandlers.has(type)) {
        this.eventHandlers.set(type, [])
      }
      this.eventHandlers.get(type).push(handler)
    })

    // Return unsubscribe function
    return () => {
      typeArray.forEach(type => {
        if (this.eventHandlers.has(type)) {
          const handlers = this.eventHandlers.get(type)
          const index = handlers.indexOf(handler)
          if (index > -1) handlers.splice(index, 1)
        }
      })
    }
  }

  /**
   * Register a handler for specific message types (legacy pattern - kept for compatibility)
   * @param {string|string[]} types - Message type(s) to listen for
   * @param {Function} handler - Callback function
   * @returns {Function} - Unsubscribe function
   */
  onMessage(types, handler) {
    const typeArray = Array.isArray(types) ? types : [types]
    typeArray.forEach(type => {
      if (!this.messageHandlers.has(type)) {
        this.messageHandlers.set(type, [])
      }
      this.messageHandlers.get(type).push(handler)
    })

    return () => {
      typeArray.forEach(type => {
        if (this.messageHandlers.has(type)) {
          const handlers = this.messageHandlers.get(type)
          const index = handlers.indexOf(handler)
          if (index > -1) handlers.splice(index, 1)
        }
      })
    }
  }

  /**
   * Send a message and optionally wait for response
   * @param {Object} message - Message to send
   * @param {boolean} waitForResponse - Whether to wait for response
   * @returns {Promise<Object>|void}
   */
  send(message, waitForResponse = false) {
    if (!this.isConnected || !this.ws) {
      if (waitForResponse) {
        return Promise.reject(new Error('WebSocket not connected'))
      }
      console.warn('[WebSocket] Not connected, message not sent')
      return
    }

    if (waitForResponse) {
      const requestId = Date.now().toString() + Math.random().toString(36)
      const messageWithId = { ...message, requestId }

      return new Promise((resolve, reject) => {
        this.pendingRequests.set(requestId, { resolve, reject })
        this.ws.send(JSON.stringify(messageWithId))

        // Timeout after 30 seconds
        setTimeout(() => {
          if (this.pendingRequests.has(requestId)) {
            this.pendingRequests.delete(requestId)
            reject(new Error('Request timeout'))
          }
        }, 30000)
      })
    }

    this.ws.send(JSON.stringify(message))
  }

  /**
   * Get ticker data
   * @param {string} pair - Trading pair (e.g., 'BTC/USD')
   * @returns {Promise<Object>}
   */
  async getTicker(pair) {
    return this.send({ type: 'get_ticker', pair }, true)
  }

  /**
   * Get balance data
   * @returns {Promise<Object>}
   */
  async getBalance() {
    return this.send({ type: 'get_balance' }, true)
  }

  /**
   * Get status (P&L)
   * @returns {Promise<Object>}
   */
  async getStatus() {
    return this.send({ type: 'get_status' }, true)
  }

  /**
   * Get connection status
   * @returns {boolean}
   */
  isConnected() {
    return this.isConnected
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.isConnected = false
    this.messageHandlers.clear()
    this.eventHandlers.clear()
    this.pendingRequests.clear()
  }
}

// Singleton instance
export const websocketService = new WebSocketService()