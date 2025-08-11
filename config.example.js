// Example configuration file
// Copy this file to config.js and add your actual API keys

const config = {
  // Claude AI API Key - Get from https://console.anthropic.com/
  CLAUDE_API_KEY: 'your-claude-api-key-here',
  
  // Other configuration options
  API_URL: 'https://api.anthropic.com/v1/messages',
  MODEL: 'claude-3-5-sonnet-20240620',
  MAX_TOKENS: 4000
};

// Export for different environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = config;
} else if (typeof window !== 'undefined') {
  window.CONFIG = config;
}