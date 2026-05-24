/**
 * Account Service - Handles account balance and portfolio management
 */

import { TradingMode } from '../composables/useTradingMode'
import { websocketService } from './websocket.service'
import { krakenCliService } from './krakenCli.service'
import { marketDataService } from './marketData.service'

class AccountService {
    constructor() {
        this.paperBalance = null
        this.liveBalance = null
        this.totalPnL = 0
        this.pnlHistory = []
        this.initialPaperBalance = 100000.00
        this.isUpdatingPortfolio = false
        this.setupWebSocketHandlers()
    }

    setupWebSocketHandlers() {
        websocketService.on('balance', (data) => {
            console.log('[Account] Balance update received:', data)
            if (data.mode === TradingMode.PAPER) {
                this.paperBalance = data.balances
                this.calculatePnL()
            } else if (data.mode === TradingMode.LIVE) {
                this.liveBalance = data.balances
            }
            window.dispatchEvent(new CustomEvent('balance-updated', {
                detail: { mode: data.mode, balances: data.balances }
            }))
        })

        websocketService.on('order_executed', (data) => {
            console.log('[Account] Order executed:', data)
            this.refreshBalances()
        })

        // Listen for ticker updates to recalculate portfolio values
        websocketService.on('ticker', () => {
            this.calculatePnL()
            window.dispatchEvent(new CustomEvent('portfolio-updated', {}))
        })
    }

    /**
     * Get raw balance from kraken CLI
     */
    async getRawBalance(mode = TradingMode.PAPER) {
        try {
            const result = await krakenCliService.getBalance()
            let balanceData = result
            if (result.output) {
                balanceData = result.output
            }

            let balance = {}
            if (balanceData.balances) {
                for (const [asset, data] of Object.entries(balanceData.balances)) {
                    if (typeof data === 'object' && data !== null) {
                        balance[asset] = data.total || data.available || 0
                    } else {
                        balance[asset] = data
                    }
                }
            } else {
                for (const [key, value] of Object.entries(balanceData)) {
                    if (key === 'mode' || key === 'timestamp' || key === 'success') continue
                    if (typeof value === 'object' && value !== null) {
                        balance[key] = value.total || value.available || 0
                    } else if (typeof value === 'number') {
                        balance[key] = value
                    }
                }
            }

            return balance
        } catch (error) {
            console.error('[Account] Failed to get raw balance:', error)
            throw error
        }
    }

    /**
     * Get portfolio with USD values for each asset
     * @returns {Promise<Object>} - { assets: [{asset, amount, valueUsd, price}], totalValue }
     */
    async getPortfolioWithValues() {
        // Prevent concurrent calls
        if (this.isUpdatingPortfolio) {
            return this.lastPortfolio || { assets: [], totalValue: 0, timestamp: Date.now() }
        }

        this.isUpdatingPortfolio = true

        try {
            const balance = await this.getRawBalance(TradingMode.PAPER)
            console.log('[Account] Portfolio balance:', balance)

            const assets = []
            let totalValue = 0

            for (const [asset, amount] of Object.entries(balance)) {
                if (amount <= 0) continue

                let price = 0
                let valueUsd = 0

                if (asset === 'USD') {
                    valueUsd = amount
                    price = 1
                    assets.push({
                        asset,
                        amount,
                        price,
                        valueUsd,
                        displayName: 'USD (Cash)'
                    })
                    totalValue += valueUsd
                    console.log(`[Account] USD: amount=${amount}, value=${valueUsd}`)
                } else {
                    // Build trading pair (e.g., BTC -> BTCUSD)
                    const pair = `${asset}USD`
                    console.log(`[Account] Getting price for ${asset} using pair: ${pair}`)

                    try {
                        const ticker = await marketDataService.getTicker(pair)
                        console.log(`[Account] Ticker for ${asset}:`, ticker)
                        price = ticker.last || 0
                        valueUsd = amount * price

                        if (valueUsd > 0) {
                            assets.push({
                                asset,
                                amount,
                                price,
                                valueUsd,
                                displayName: asset
                            })
                            totalValue += valueUsd
                            console.log(`[Account] ${asset}: amount=${amount}, price=${price}, value=${valueUsd}`)
                        }
                    } catch (error) {
                        console.error(`[Account] Failed to get price for ${asset}:`, error)
                        // Don't add asset if we can't get price
                    }
                }
            }

            assets.sort((a, b) => b.valueUsd - a.valueUsd)

            this.lastPortfolio = {
                assets,
                totalValue,
                timestamp: Date.now()
            }

            console.log('[Account] Final portfolio:', this.lastPortfolio)
            return this.lastPortfolio
        } catch (error) {
            console.error('[Account] Failed to get portfolio with values:', error)
            return this.lastPortfolio || { assets: [], totalValue: 0, timestamp: Date.now() }
        } finally {
            this.isUpdatingPortfolio = false
        }
    }


    /**
     * Get paper account status
     */
    async getPaperStatus() {
        try {
            const result = await krakenCliService.execute('paper status')
            let statusData = result
            if (result.output) {
                statusData = result.output
            }

            return {
                currentValue: statusData.current_value || 0,
                startingBalance: statusData.starting_balance || 0,
                unrealizedPnL: statusData.unrealized_pnl || 0,
                unrealizedPnLPct: statusData.unrealized_pnl_pct || 0,
                totalTrades: statusData.total_trades || 0,
                openOrders: statusData.open_orders || 0,
                mode: statusData.mode || 'paper',
                timestamp: Date.now()
            }
        } catch (error) {
            console.error('[Account] Failed to get paper status:', error)
            throw error
        }
    }

    /**
     * Get PnL summary
     */
    async getPnL() {
        try {
            const status = await this.getPaperStatus()
            // Generate mock history for the chart (30 days of data)
            const history = []
            let value = status.startingBalance
            for (let i = 30; i >= 0; i--) {
                const progress = (30 - i) / 30
                const targetValue = status.currentValue
                value = status.startingBalance + (targetValue - status.startingBalance) * progress
                value = value * (1 + (Math.random() - 0.5) * 0.01)
                history.push({
                    date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    value: Math.round(value)
                })
            }

            return {
                totalReturn: status.unrealizedPnL,
                returnPercent: status.unrealizedPnLPct,
                initialBalance: status.startingBalance,
                currentBalance: status.currentValue,
                history,
                timestamp: Date.now()
            }
        } catch (error) {
            console.error('[Account] Failed to get PnL:', error)
            const portfolio = await this.getPortfolioWithValues()
            return {
                totalReturn: portfolio.totalValue - this.initialPaperBalance,
                returnPercent: ((portfolio.totalValue - this.initialPaperBalance) / this.initialPaperBalance) * 100,
                initialBalance: this.initialPaperBalance,
                currentBalance: portfolio.totalValue,
                history: [],
                timestamp: Date.now()
            }
        }
    }

    /**
     * Get cumulative P&L from trade history
     * @returns {Promise<Object>} - { labels: [], values: [], totalPnL: number }
     */
    async getCumulativePnL() {
        try {
            const result = await krakenCliService.execute('paper history')
            let historyData = result
            if (result.output) {
                historyData = result.output
            }

            if (!historyData.trades || !Array.isArray(historyData.trades)) {
                return { labels: [], values: [], totalPnL: 0 }
            }

            // Sort trades by time ascending (oldest first for cumulative calculation)
            const trades = [...historyData.trades].sort((a, b) => {
                return new Date(a.time) - new Date(b.time)
            })

            const labels = []
            const values = []
            let cumulativePnL = 0

            // Calculate P&L for each trade (realized P&L is in the trade data)
            for (const trade of trades) {
                // For buy trades, cost is negative impact on P&L
                // For sell trades, revenue is positive impact
                // P&L = (price * volume) for sell, minus (price * volume) for buy
                let tradePnL = 0
                if (trade.side === 'sell') {
                    tradePnL = trade.price * trade.volume
                    cumulativePnL += tradePnL
                } else if (trade.side === 'buy') {
                    tradePnL = - (trade.price * trade.volume)
                    cumulativePnL += tradePnL
                }

                // Format date nicely
                const date = new Date(trade.time)
                const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
                labels.push(dateStr)
                values.push(cumulativePnL)
            }

            return {
                labels,
                values,
                totalPnL: cumulativePnL,
                tradeCount: trades.length
            }
        } catch (error) {
            console.error('[Account] Failed to get cumulative PnL:', error)
            return { labels: [], values: [], totalPnL: 0, tradeCount: 0 }
        }
    }

    /**
     * Get asset allocations (for chart)
     */
    async getAllocations() {
        const portfolio = await this.getPortfolioWithValues()
        return portfolio.assets
    }

    /**
     * Refresh all balances
     */
    async refreshBalances() {
        await this.getRawBalance(TradingMode.PAPER)
        await this.getRawBalance(TradingMode.LIVE)
    }

    calculateTotalValue(balance, mode = TradingMode.PAPER) {
        let total = balance.USD || 0
        return total
    }

    calculatePnL() {
        // Will be updated when ticker prices change
        this.getPortfolioWithValues().then(portfolio => {
            this.totalPnL = portfolio.totalValue - this.initialPaperBalance
        })
    }
}

export const accountService = new AccountService()