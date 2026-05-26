import { websocketService } from './websocket.service'

class StrategiesService {
    constructor() {
        this.strategies = []
    }

    async getStrategies() {
        console.log('[Strategies] Fetching strategies...')
        
        return new Promise((resolve, reject) => {
            let resolved = false
            let unsubscribe = null

            const handler = (data) => {
                if (resolved) return
                if (data.strategies) {
                    resolved = true
                    if (unsubscribe) unsubscribe()
                    console.log('[Strategies] Received:', data.strategies)
                    this.strategies = data.strategies
                    resolve([...this.strategies])
                }
            }

            unsubscribe = websocketService.on('strategy_list', handler)
            websocketService.send({ type: 'list_strategies' })

            setTimeout(() => {
                if (!resolved) {
                    resolved = true
                    if (unsubscribe) unsubscribe()
                    reject(new Error('Request timeout'))
                }
            }, 10000)
        })
    }

    async getStrategyDetails(name) {
        console.log('[Strategies] Fetching details for:', name)
        
        return new Promise((resolve, reject) => {
            let resolved = false
            let unsubscribe = null

            const handler = (data) => {
                if (resolved) return
                if (data.strategy && data.strategy.name === name) {
                    resolved = true
                    if (unsubscribe) unsubscribe()
                    console.log('[Strategies] Details received:', data.strategy)
                    resolve(data.strategy)
                }
            }

            unsubscribe = websocketService.on('strategy_details', handler)
            websocketService.send({ type: 'get_strategy', name })

            setTimeout(() => {
                if (!resolved) {
                    resolved = true
                    if (unsubscribe) unsubscribe()
                    reject(new Error('Request timeout'))
                }
            }, 10000)
        })
    }

    async addStrategy(strategy) {
        console.log('[Strategies] Adding strategy:', strategy.name)
        websocketService.send({ type: 'add_strategy', strategy })
        // Don't wait for response - just send
        return { success: true, name: strategy.name }
    }

    async removeStrategy(name) {
        console.log('[Strategies] Removing strategy:', name)
        websocketService.send({ type: 'remove_strategy', name })
        return { success: true, name }
    }

    async updateStrategy(oldName, updatedStrategy) {
        console.log('[Strategies] Updating strategy:', oldName, '->', updatedStrategy.name)
        websocketService.send({
            type: 'update_strategy',
            name: oldName,
            strategy: updatedStrategy
        })
        return { success: true, oldName, newName: updatedStrategy.name }
    }

    loadStrategies() {
        websocketService.send({ type: 'list_strategies' })
    }
}

export const strategiesService = new StrategiesService()