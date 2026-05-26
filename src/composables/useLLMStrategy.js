/**
 * LLM Strategy Composable - Manages AI strategy generation
 */

import { ref } from 'vue'
import { llmService } from '../services/llm.service'
import { useToast } from './useToast'

export function useLLMStrategy() {
    const { show: showToast } = useToast()
    const isGenerating = ref(false)
    const lastGeneratedStrategy = ref(null)
    const generationError = ref(null)

    const generateStrategy = async (description) => {
        if (!description || description.trim().length === 0) {
            showToast('Invalid Input', 'Please provide a strategy description.', 'error')
            return null
        }

        isGenerating.value = true
        generationError.value = null
        lastGeneratedStrategy.value = null

        showToast(
            'Generating Strategy...', 
            'The AI is translating your natural language into a trading strategy.', 
            'info'
        )

        try {
            const result = await llmService.generateStrategy(description)
            
            // Handle both response types
            const strategy = result.strategy || (result.strategy_generated_and_added?.strategy)
            
            if (strategy) {
                lastGeneratedStrategy.value = strategy
                showToast(
                    'Strategy Ready!', 
                    `"${strategy.name}" has been generated and activated.`, 
                    'success'
                )
                return strategy
            } else if (result.error) {
                throw new Error(result.error)
            } else {
                throw new Error('No strategy returned from LLM')
            }
        } catch (error) {
            generationError.value = error.message
            showToast(
                'Generation Failed', 
                error.message || 'Failed to generate strategy. Please try again.', 
                'error'
            )
            return null
        } finally {
            isGenerating.value = false
        }
    }

    const clearLastGenerated = () => {
        lastGeneratedStrategy.value = null
        generationError.value = null
    }

    return {
        isGenerating,
        lastGeneratedStrategy,
        generationError,
        generateStrategy,
        clearLastGenerated
    }
}