/**
 * Account Service - Handles account balance and portfolio management
 * Interfaces with kraken-cli for balance queries and account info
 */

import { TradingMode } from '../composables/useTradingMode'

class AccountService {
  constructor() {
    // Paper trading balances (mock data)
    this.paperBalance = {
      USD: 100000.00,
      BTC: 0.05,
      ETH: 1.25,
      SOL: 0,
      xAAPL: 5.00,
      xNVDA: 0,
      USDT: 5000.00
    }
    
    // Live trading balances (start at zero for safety)
    this.liveBalance = {
      USD: 0,
      BTC: 0,
      ETH: 0,
      SOL: 0,
      xAAPL: 0,
      xNVDA: 0,
      USDT: 0
    }
    
    this.initialPaperBalance = 100000.00
    this.totalPnL = 1420.50
    this.pnlHistory = this.initPnLHistory()
  }

  initPnLHistory() {
    const history = []
    let value = 100000
    for (let i = 30; i >= 0; i--) {
      value = value * (1 + (Math.random() - 0.5) * 0.02)
      history.push({
        date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        value: Math.round(value)
      })
    }
    return history
  }

  /**
   * Get account balance
   * @param {string} mode - 'paper' or 'live'
   * @returns {Promise<Object>}
   */
  async getBalance(mode = TradingMode.PAPER) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 50))
    
    const balance = mode === TradingMode.PAPER ? this.paperBalance : this.liveBalance
    const totalValue = this.calculateTotalValue(balance, mode)
    
    return {
      ...balance,
      totalValue,
      mode,
      timestamp: Date.now()
    }
  }

  /**
   * Get all balances (both paper and live)
   * @returns {Promise<Object>}
   */
  async getAllBalances() {
    const [paper, live] = await Promise.all([
      this.getBalance(TradingMode.PAPER),
      this.getBalance(TradingMode.LIVE)
    ])
    
    return { paper, live }
  }

  /**
   * Calculate total portfolio value in USD
   * @param {Object} balance - Balance object
   * @param {string} mode - Trading mode
   * @returns {number}
   */
  calculateTotalValue(balance, mode = TradingMode.PAPER) {
    // Mock asset prices - in production, fetch from marketDataService
    const prices = {
      BTC: 91245.50,
      ETH: 3412.10,
      SOL: 178.50,
      xAAPL: 185.20,
      xNVDA: 892.50,
      USDT: 1.00
    }
    
    let total = balance.USD || 0
    for (const [asset, amount] of Object.entries(balance)) {
      if (asset !== 'USD' && prices[asset]) {
        total += amount * prices[asset]
      }
    }
    return total
  }

  /**
   * Get PnL summary
   * @returns {Promise<Object>}
   */
  async getPnL() {
    await new Promise(resolve => setTimeout(resolve, 50))
    
    const currentValue = this.calculateTotalValue(this.paperBalance, TradingMode.PAPER)
    const totalReturn = currentValue - this.initialPaperBalance
    const returnPercent = (totalReturn / this.initialPaperBalance) * 100
    
    return {
      totalReturn,
      returnPercent,
      initialBalance: this.initialPaperBalance,
      currentBalance: currentValue,
      history: this.pnlHistory,
      timestamp: Date.now()
    }
  }

  /**
   * Update balance after trade
   * @param {string} side - 'buy' or 'sell'
   * @param {string} asset - Asset symbol
   * @param {number} volume - Trade volume
   * @param {number} price - Execution price
   * @param {string} mode - Trading mode
   */
  async updateBalance(side, asset, volume, price, mode = TradingMode.PAPER) {
    const balance = mode === TradingMode.PAPER ? this.paperBalance : this.liveBalance
    const cost = volume * price
    
    if (side === 'buy') {
      balance.USD = (balance.USD || 0) - cost
      balance[asset] = (balance[asset] || 0) + volume
    } else if (side === 'sell') {
      balance.USD = (balance.USD || 0) + cost
      balance[asset] = (balance[asset] || 0) - volume
    }
    
    // Update PnL if paper mode
    if (mode === TradingMode.PAPER) {
      const currentValue = this.calculateTotalValue(this.paperBalance, TradingMode.PAPER)
      this.totalPnL = currentValue - this.initialPaperBalance
    }
    
    // Dispatch event for UI updates
    window.dispatchEvent(new CustomEvent('balance-updated', { 
      detail: { mode, asset, balance: balance[asset] }
    }))
  }

  /**
   * Reset paper account to initial state
   * @returns {Promise<void>}
   */
  async resetPaperAccount() {
    await new Promise(resolve => setTimeout(resolve, 100))
    
    this.paperBalance = {
      USD: 100000.00,
      BTC: 0.05,
      ETH: 1.25,
      SOL: 0,
      xAAPL: 5.00,
      xNVDA: 0,
      USDT: 5000.00
    }
    this.totalPnL = 1420.50
    this.pnlHistory = this.initPnLHistory()
    
    window.dispatchEvent(new CustomEvent('account-reset', { detail: { mode: TradingMode.PAPER } }))
  }

  /**
   * Get asset holdings summary
   * @param {string} mode - Trading mode
   * @returns {Promise<Array>}
   */
  async getHoldings(mode = TradingMode.PAPER) {
    const balance = mode === TradingMode.PAPER ? this.paperBalance : this.liveBalance
    const prices = {
      BTC: 91245.50,
      ETH: 3412.10,
      SOL: 178.50,
      xAAPL: 185.20,
      xNVDA: 892.50,
      USDT: 1.00
    }
    
    const holdings = []
    for (const [asset, amount] of Object.entries(balance)) {
      if (asset !== 'USD' && amount > 0) {
        const price = prices[asset] || 0
        holdings.push({
          asset,
          amount,
          value: amount * price,
          price,
          allocation: 0 // Will calculate after total
        })
      }
    }
    
    const totalValue = holdings.reduce((sum, h) => sum + h.value, 0) + (balance.USD || 0)
    holdings.forEach(h => {
      h.allocation = (h.value / totalValue) * 100
    })
    
    return holdings.sort((a, b) => b.value - a.value)
  }
}

export const accountService = new AccountService()