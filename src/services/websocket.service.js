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
    this.eventHandlers = new Map()
    this.pendingRequests = new Map()
    this.connectionPromise = null  // Track ongoing connection
  }

  /**
   * Connect to WebSocket server
   * @returns {Promise<void>}
   */
  connect() {
    // If already connected, return immediately
    if (this.isConnected && this.ws?.readyState === WebSocket.OPEN) {
      return Promise.resolve()
    }
    
    // If connection is in progress, return existing promise
    if (this.connectionPromise) {
      return this.connectionPromise
    }
    
    console.log('[WebSocket] Attempting to connect to ws://localhost:8080')
    
    this.connectionPromise = new Promise((resolve, reject) => {
      this.ws = new WebSocket('wss://kraken-agent-server.fly.dev')

      this.ws.onopen = () => {
        console.log('[WebSocket] ✅ Connected to server')
        this.isConnected = true
        this.reconnectAttempts = 0
        this.connectionPromise = null
        resolve()
      }

      this.ws.onmessage = (event) => {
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
      }

      this.ws.onclose = (event) => {
        console.log(`[WebSocket] Disconnected (code: ${event.code})`)
        this.isConnected = false
        this.connectionPromise = null
        this.attemptReconnect()
      }
    })
    
    return this.connectionPromise
  }

  /**
   * Attempt to reconnect with exponential backoff
   */
  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      const delay = 2000 * Math.pow(2, this.reconnectAttempts - 1)
      console.log(`[WebSocket] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
      setTimeout(() => {
        this.connectionPromise = null
        this.connect().catch(() => {})
      }, delay)
    } else {
      console.error('[WebSocket] Max reconnection attempts reached')
    }
  }

  /**
   * Handle incoming messages and route to registered handlers
   */
  handleMessage(data) {
    const { type, ...rest } = data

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

    // Emit to typed event handlers
    if (this.eventHandlers.has(type)) {
      this.eventHandlers.get(type).forEach(handler => {
        try {
          handler(rest)
        } catch (e) {
          console.error(`[WebSocket] Error in event handler for "${type}":`, e)
        }
      })
    }

    // Dispatch to legacy message handlers
    if (this.messageHandlers.has(type)) {
      this.messageHandlers.get(type).forEach(handler => handler(rest))
    }

    // Dispatch to wildcard handlers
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
   * Register a handler for specific event types
   */
  on(types, handler) {
    const typeArray = Array.isArray(types) ? types : [types]
    typeArray.forEach(type => {
      if (!this.eventHandlers.has(type)) {
        this.eventHandlers.set(type, [])
      }
      this.eventHandlers.get(type).push(handler)
    })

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
   * Register a handler for specific message types (legacy)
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
   * Send a message - automatically waits for connection if needed
   * @param {Object} message - Message to send
   * @param {boolean} waitForResponse - Whether to wait for response
   * @returns {Promise<Object>|void}
   */
  send(message, waitForResponse = false) {
    // Ensure connection is established first
    return this.connect().then(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        if (waitForResponse) {
          throw new Error('WebSocket not connected')
        }
        console.warn('[WebSocket] Not connected, message not sent')
        return
      }

      if (waitForResponse) {
        const requestId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        const messageWithId = { ...message, requestId }

        return new Promise((resolve, reject) => {
          this.pendingRequests.set(requestId, { resolve, reject })
          this.ws.send(JSON.stringify(messageWithId))

          setTimeout(() => {
            if (this.pendingRequests.has(requestId)) {
              this.pendingRequests.delete(requestId)
              reject(new Error('Request timeout'))
            }
          }, 30000)
        })
      }

      this.ws.send(JSON.stringify(message))
      return Promise.resolve()
    })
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
    return this.isConnected && this.ws?.readyState === WebSocket.OPEN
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
    this.connectionPromise = null
    this.messageHandlers.clear()
    this.eventHandlers.clear()
    this.pendingRequests.clear()
  }
}

// Singleton instance
export const websocketService = new WebSocketService()