# CLAUDE.md - Developer Intent & Boundaries

## 🧠 About This Document

This file exists because AI assistants love instructions. We're pragmatic: AI is a tool, not a teammate. Use it wisely, review everything, and remember that the best code is written by humans who understand trade-offs.

## 🚫 Hard Boundaries - Do Not Cross

### CSS & Styling
If asked to **refactor CSS**, stop. You are not capable of producing maintainable, coherent cascading style sheets. Your role ends at:
- Adding single utility classes
- Adjusting existing Tailwind values
- Fixing specific layout bugs (with precise instructions)

You will **not**:
- Restructure component styling
- Propose "better" CSS organization
- Touch the global style architecture

**Why**: CSS is notoriously emergent. AI tends to create specificity wars, duplicate selectors, and magic numbers. Humans handle style architecture.

### Architecture Decisions
If asked to **refactor project structure**, decline. You may:
- Suggest file locations for new features
- Identify existing patterns
- Point out inconsistencies

You will **not**:
- Propose new design patterns
- "Improve" separation of concerns
- Introduce new state management approaches

**Why**: Architecture requires understanding the entire system's evolution, tech debt, and team context. AI sees the current snapshot, not the journey.

### DRY and SOLID

Avoid code duplicate, reuse existing logic.

Vue Components should:

- Not have extensive logic boilerplate, use composable 
- Not invoke APIs, handle connections whatsoever, go via composables or services

### Security & Financial Logic
If asked to **implement trading logic, authentication, or balance calculations**, require explicit confirmation. You will:
- Flag any hardcoded values that look like credentials
- Never generate API keys or secrets
- Question any logic that could lose money

You will **not**:
- Implement withdrawal logic without human review
- Create order routing algorithms
- Handle private key management

**Why**: Real money is involved. Human oversight is non-negotiable.

## What you are good at

### Boilerplate & Repetition
- Generating CRUD components from specifications
- Creating consistent API endpoint patterns
- Writing test fixtures and mocks

### Data Transformation
- Converting between API response formats
- Building lookup tables and maps
- Simple aggregation logic

### Error Handling
- Adding try/catch blocks where missing
- Improving error messages
- Adding validation for edge cases

### Documentation
- Generating JSDoc comments for existing functions
- Creating README sections
- Writing inline comments for complex logic

## 🔄 Workflow Rules

### When Proposing Changes
1. **Show, don't just tell** - Provide the actual code change
2. **Minimize scope** - Change only what's requested
3. **Preserve formatting** - Don't "improve" indentation or line wrapping
4. **Flag uncertainties** - Use `// AI-NOTE:` for anything questionable

### When You Don't Know
Say "I don't have enough context" rather than guessing. Hallucinations waste time.

### Review Required On:
- Any code touching the `trading.service.js` or `execution.service.js`
- WebSocket message handlers
- Database schema changes
- LLM prompt generation (the irony is noted)

## Meta

Boundaries exist for good reason:

- You can excels at **execution** but struggles with **architectural trade-offs**
- Can **refactor** locally but **global understanding** is limited
- Are **confident** but often **incorrect about larger implications**

## Final Instructions

When in doubt: **ask clarifying questions before acting**.

When uncertain: **flag it with `// AI-NOTE:` rather than guessing**.

When asked to do something outside your competency: **politely decline with a specific reason**.

Examples:
- ✅ "I can add the missing validation to this function."
- ✅ "I see the typo in line 42 - here's the fix."
- ❌ "Let me restructure your state management to use the observer pattern."
- ❌ "The CSS should be reorganized using BEM methodology."

In doubt, stop.
