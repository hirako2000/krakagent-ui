import { ref } from 'vue'
import { llmService } from '../services/llm.service'
import { useToast } from './useToast'
import { skills, categories } from '../skills'

export function useSkills() {
  const { show: showToast } = useToast()
  const selectedSkill = ref(null)
  const skillParams = ref({})
  const isGenerating = ref(false)
  const lastGeneratedStrategy = ref(null)
  
  const getAllCategories = () => {
    return Object.values(categories)
  }
  
  const getSkillsInCategory = (categoryId) => {
    const category = categories[categoryId]
    if (!category) return []
    return category.skills.map(skillId => skills[skillId]).filter(Boolean)
  }
  
  const selectSkill = (skill) => {
    selectedSkill.value = skill
    // Initialize params with defaults
    const params = {}
    for (const [key, config] of Object.entries(skill.parameters)) {
      params[key] = config.default
    }
    skillParams.value = params
  }
  
  const updateParam = (key, value) => {
    skillParams.value[key] = value
  }
  
  const buildPrompt = () => {
    if (!selectedSkill.value) return ''
    
    let prompt = selectedSkill.value.promptTemplate
    const params = { ...skillParams.value }
    
    // Add computed values
    if (params.btcPercent !== undefined && params.ethPercent !== undefined && params.solPercent !== undefined) {
      params.usdPercent = 100 - (params.btcPercent + params.ethPercent + params.solPercent)
    }
    
    if (params.assets) {
      params.assetsList = params.assets.join(', ')
    }
    
    // Replace all {{key}} placeholders
    for (const [key, value] of Object.entries(params)) {
      prompt = prompt.replace(new RegExp(`{{${key}}}`, 'g'), value)
    }
    
    return prompt
  }
  
  const generateStrategy = async () => {
    if (!selectedSkill.value) {
      showToast('No Skill Selected', 'Please select a strategy template first', 'error')
      return null
    }
    
    isGenerating.value = true
    lastGeneratedStrategy.value = null
    
    const prompt = buildPrompt()
    
    showToast('Generating...', `Creating ${selectedSkill.value.name}`, 'info')
    
    try {
      const result = await llmService.generateStrategy(prompt)
      const strategy = result.strategy || (result.strategy_generated_and_added?.strategy)
      
      if (strategy) {
        lastGeneratedStrategy.value = strategy
        showToast('Success!', `"${strategy.name}" created`, 'success')
        return strategy
      } else {
        throw new Error('No strategy returned')
      }
    } catch (error) {
      showToast('Failed', error.message, 'error')
      return null
    } finally {
      isGenerating.value = false
    }
  }
  
  const clearSelection = () => {
    selectedSkill.value = null
    skillParams.value = {}
    lastGeneratedStrategy.value = null
  }
  
  return {
    selectedSkill,
    skillParams,
    isGenerating,
    lastGeneratedStrategy,
    getAllCategories,
    getSkillsInCategory,
    selectSkill,
    updateParam,
    generateStrategy,
    clearSelection
  }
}