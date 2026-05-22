// src/utils/icons.js

// Curated list of Lucide icons suitable for learning actions
export const LEARNING_ICONS = [
  // Core learning actions
  'lightbulb',         // Idea/explanation
  'calculator',        // Calculation
  'book-open',         // Read/learn
  'search',           // Explore/investigate
  'target',           // Focus/practice
  'zap',              // Quick/energetic
  'brain',            // Think/understand
  'puzzle',           // Problem solving
  
  // Explanation types
  'eye',              // Visual/show
  'volume-2',         // Listen/explain
  'file-text',        // Text/notes
  'list',             // List/steps
  'map',              // Overview/map
  'git-branch',       // Connections/related
  
  // Practice & application
  'play',             // Start/begin
  'repeat',           // Repeat/practice
  'trending-up',      // Progress/advance
  'flag',             // Goal/complete
  'award',            // Achievement/test
  'check-circle',     // Verify/confirm
  
  // Exploration
  'compass',          // Explore/discover
  'globe',            // Real-world
  'history',          // Historical context
  'users',            // Social/discussion
  'star',             // Favorite/important
  'help-circle',      // Question/help
  
  // Difficulty levels
  'mountain',         // Challenge/hard
  'waves',            // Flow/easy
  'bar-chart',        // Analysis/complex
  'puzzle',           // Puzzle/problem
  
  // Subjects
  'atom',             // Science/physics
  'function',         // Math
  'pen-tool',         // Writing/art
  'music',           // Music/rhythm
  'code',            // Programming
  'flask',           // Chemistry/experiment
]

// Map action keywords to likely icons
export const ACTION_ICON_MAP = {
  // General learning
  'example': 'lightbulb',
  'explain': 'book-open',
  'show': 'eye',
  'demonstrate': 'zap',
  'understand': 'brain',
  'learn': 'book-open',
  'explore': 'compass',
  
  // Practice
  'practice': 'repeat',
  'problem': 'puzzle',
  'test': 'award',
  'quiz': 'help-circle',
  'exercise': 'target',
  'try': 'play',
  
  // Explanation types
  'visual': 'eye',
  'listen': 'volume-2',
  'steps': 'list',
  'guide': 'map',
  'method': 'git-branch',
  
  // Applications
  'real-world': 'globe',
  'application': 'globe',
  'use': 'zap',
  'practical': 'trending-up',
  
  // Subjects
  'math': 'calculator',
  'calculate': 'calculator',
  'formula': 'function',
  'science': 'atom',
  'physics': 'atom',
  'chemistry': 'flask',
  'biology': 'leaf',
  'history': 'history',
  'philosophy': 'brain',
  'literature': 'pen-tool',
  'art': 'pen-tool',
  'music': 'music',
  'code': 'code',
  
  // Difficulty
  'hard': 'mountain',
  'challenge': 'mountain',
  'easy': 'waves',
  'simple': 'waves',
  'advanced': 'trending-up',
  'basic': 'arrow-down',
  
  // Emotions/needs
  'confused': 'help-circle',
  'stuck': 'help-circle',
  'curious': 'search',
  'excited': 'zap',
  'review': 'repeat',
  'summary': 'file-text',
}

// Function to find the best icon for an action
export const getIconForAction = (actionText) => {
  const lowerAction = actionText.toLowerCase()
  
  // Check for direct keyword matches
  for (const [keyword, icon] of Object.entries(ACTION_ICON_MAP)) {
    if (lowerAction.includes(keyword)) {
      return icon
    }
  }
  
  // Fallback to general learning icons based on action type
  if (lowerAction.includes('?') || lowerAction.includes('how') || lowerAction.includes('what')) {
    return 'help-circle'
  } else if (lowerAction.includes('show') || lowerAction.includes('see')) {
    return 'eye'
  } else if (lowerAction.includes('try') || lowerAction.includes('attempt')) {
    return 'play'
  } else if (lowerAction.includes('review') || lowerAction.includes('repeat')) {
    return 'repeat'
  } else if (lowerAction.includes('example') || lowerAction.includes('instance')) {
    return 'lightbulb'
  }
  
  // Default icon
  return 'arrow-right'
}

// Function to get a random subset of icons for LLM to choose from
export const getRandomIconSubset = (count = 6) => {
  const shuffled = [...LEARNING_ICONS].sort(() => 0.5 - Math.random())
  return shuffled.slice(0, count)
}