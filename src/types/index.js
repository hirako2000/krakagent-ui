// Asset Types
export const AssetClass = {
  CRYPTO: 'crypto',
  TOKENIZED_ASSET: 'tokenized_asset',
  FOREX: 'forex',
  FUTURES: 'futures'
}

// Order Types
export const OrderType = {
  MARKET: 'market',
  LIMIT: 'limit',
  STOP: 'stop',
  STOP_LIMIT: 'stop_limit',
  TRAILING_STOP: 'trailing_stop'
}

// Order Side
export const OrderSide = {
  BUY: 'buy',
  SELL: 'sell'
}

// Execution Status
export const ExecutionStatus = {
  PENDING: 'pending',
  EXECUTED: 'executed',
  FAILED: 'failed',
  CANCELLED: 'cancelled'
}