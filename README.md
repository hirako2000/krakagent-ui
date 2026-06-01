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

The backend piece of this system must be running

```bash
pnpm install
pnpm dev
```

## Features

| Feature | Description |
|---------|-------------|
| Natural Language Automation | Create strategies from prompts |
| Strategy Skills | Create common strategies via Wizards |
| Agent Monitoring | Autonomous decision cycle with strategies |
| Paper Trading | Place market/limit orders, portfolio, history |
| CLI Bridge | Terminal for `kraken cli` commands |
| WebSocket | Real-time price feeds |

## Backend

For the server. See [krakagent-server](https://github.com/hirako2000/krakagent-server).


## Strategies

Create automated trading strategies two ways:

### Natural Language

Describe your strategy in plain English. The LLM generates and activates it.

```
"Buy BTC when RSI drops below 30, sell when above 70, every hour"
```

### Skills

Pick from skills with guided parameters. These are user assisted, but also use NLP/LLM under the hood.

| Category | Skills |
|----------|--------|
| Rebalancing | Equal Weight, Fixed Ratio |
| DCA | Time-Based, Moving Average |
| Grid Trading | Multi-level limit orders |
| Risk Management | Stop Loss |


## Backend

For the server. See [krakagent-server](https://github.com/hirako2000/krakagent-server).