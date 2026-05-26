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

        // Handle strategy generated and added
        websocketService.on('strategy_generated_and_added', (data) => {
            console.log('[LLM] Strategy generated and added:', data)
            
            // Resolve any pending promise
            if (this.pendingRequests.has('generate')) {
                const { resolve, timeout } = this.pendingRequests.get('generate')
                clearTimeout(timeout)
                resolve(data)
                this.pendingRequests.delete('generate')
            }
            
            window.dispatchEvent(new CustomEvent('llm-generated-and-added', { detail: data }))
        })

        websocketService.on('error', (data) => {
            if (data.message && (data.message.includes('LLM') || data.message.includes('strategy'))) {
                console.error('[LLM] Error:', data)
                
                // Reject pending generate request
                if (this.pendingRequests.has('generate')) {
                    const { reject, timeout } = this.pendingRequests.get('generate')
                    clearTimeout(timeout)
                    reject(new Error(data.message))
                    this.pendingRequests.delete('generate')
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
            // Clear any existing pending request
            if (this.pendingRequests.has('generate')) {
                const { timeout } = this.pendingRequests.get('generate')
                clearTimeout(timeout)
                this.pendingRequests.delete('generate')
            }
            
            const timeout = setTimeout(() => {
                if (this.pendingRequests.has('generate')) {
                    this.pendingRequests.delete('generate')
                    reject(new Error('LLM generation timeout after 30 seconds'))
                }
            }, 30000)
            
            this.pendingRequests.set('generate', { resolve, reject, timeout })
            
            // Send generation request to server
            websocketService.send({
                type: 'generate_strategy',
                description
            })
        })
    }
}

export const llmService = new LLMService()