# KrakAgent Console

> Autonomous trading agent with CLI bridge & LLM strategy engine.

## Web Stack

- Vue & Pinia
- TailwindCSS
- Chart.js
- rsbuild

## Prerequisites

- nodejs
- [krakagent-server](https://github.com/hirako2000/krakagent-server)

## Quick Start

Also the backend piece of this system must be running


```bash
pnpm install
pnpm dev
```

## Features

| Feature | Description |
|---------|-------------|
| Agent Loop | Autonomous 8-second decision cycle with strategies (RSI, Momentum) |
| Paper/Live | Toggle between simulated and real trading |
| Risk Mgmt | Position limits, drawdown circuit breaker, backoff strategies |
| CLI Bridge | Terminal for `kraken cli` commands |
| WebSocket | Real-time price feeds |

## Backend

For the server. See [krakagent-server](https://github.com/hirako2000/krakagent-server).