/**
 * LLM Service - Handles AI-powered strategy generation
 */

import { websocketService } from './websocket.service'

class LLMService {
    constructor() {
        this.pendingRequests = new Map()
        this.setupWebSocketHandlers()
    }

    setupWebSocketHandlers() {
        // Listen for strategy generation responses
        websocketService.on('strategy_generating', (data) => {
            console.log('[LLM] Strategy generation started:', data)
            window.dispatchEvent(new CustomEvent('llm-generating', { detail: data }))
        })

        // Handle both response types
        websocketService.on('strategy_generated_and_added', (data) => {
            console.log('[LLM] Strategy generated and added:', data)
            
            const requestId = data.requestId
            if (requestId && this.pendingRequests.has(requestId)) {
                const { resolve, timeout } = this.pendingRequests.get(requestId)
                clearTimeout(timeout)
                resolve(data)
                this.pendingRequests.delete(requestId)
            }
            
            window.dispatchEvent(new CustomEvent('llm-generated-and-added', { detail: data }))
        })

        // Keep for backward compatibility
        websocketService.on('strategy_generated', (data) => {
            console.log('[LLM] Strategy generated (not added):', data)
            
            const requestId = data.requestId
            if (requestId && this.pendingRequests.has(requestId)) {
                const { resolve, timeout } = this.pendingRequests.get(requestId)
                clearTimeout(timeout)
                resolve(data)
                this.pendingRequests.delete(requestId)
            }
            
            window.dispatchEvent(new CustomEvent('llm-generated', { detail: data }))
        })

        websocketService.on('error', (data) => {
            if (data.message && (data.message.includes('LLM') || data.message.includes('strategy'))) {
                console.error('[LLM] Error:', data)
                
                // Reject any pending requests
                for (const [requestId, { reject, timeout }] of this.pendingRequests) {
                    clearTimeout(timeout)
                    reject(new Error(data.message))
                    this.pendingRequests.delete(requestId)
                }
                
                window.dispatchEvent(new CustomEvent('llm-error', { detail: data }))
            }
        })
    }

    /**
     * Generate a strategy from natural language description
     * @param {string} description - Natural language strategy description
     * @returns {Promise<Object>} - Generated strategy object
     */
    async generateStrategy(description) {
        return new Promise((resolve, reject) => {
            const requestId = crypto.randomUUID()
            
            const timeout = setTimeout(() => {
                if (this.pendingRequests.has(requestId)) {
                    this.pendingRequests.delete(requestId)
                    reject(new Error('LLM generation timeout after 30 seconds'))
                }
            }, 30000)
            
            this.pendingRequests.set(requestId, { resolve, reject, timeout })
            
            // Send generation request to server
            websocketService.send({
                type: 'generate_strategy',
                requestId,
                description
            })
        })
    }
}

export const llmService = new LLMService()