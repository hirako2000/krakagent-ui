# SKILLS.md - Strategy Templates

## Purpose

Skills generate trading strategies, also via LLM. They're templates, the AI is in charge of generating full DSL steps.

## Constraints

### Parameter Validation
Skills must validate inputs BEFORE calling the LLM:
- Asset lists cannot be empty
- Percentages must sum to ≤100
- Thresholds must be positive numbers
- Schedule strings must match predefined patterns

### Generated Strategy Requirements
The LLM must produce strategies that:

1. **Use correct DSL syntax** - No mixing `amount` with `amount_usd`
2. **Include balance checks** - Never assume sufficient funds
3. **Handle errors gracefully** - Each step should have a condition or fallback
4. **Avoid infinite loops** - No recursive buy/sell cycles

### What Skills Should NOT Generate
- Strategies without proper balance validation
- Arbitrage that doesn't account for fees
- Stop losses without price confirmation
- Strategies that could create wash trades and anything illegal

## Skill Structure

Every skill component must:
1. Collect user parameters via form inputs
2. Build a structured that represents the user prompt, it is not a system prompt.

## Prompt Engineering

Respect:

- How the DSL executor resolves variables (`$variable` syntax)
- The difference between `amount` (tokens) and `amount_usd` (USD value)
- Why sequential buys need balance refreshes
- That conditions use `"left"` and `"right"` (not `lhs`/`rhs`)

If you don't understand these, don't invent.