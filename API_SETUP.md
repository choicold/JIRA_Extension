# API Key Setup Instructions

## Security Setup Complete ✅

This repository now properly handles API keys securely:

### Files Created:
- `config.js` - Contains actual API keys (excluded from Git)
- `config.example.js` - Template file for other developers
- `.gitignore` - Updated to exclude config.js

### How to Use:
1. Copy `config.example.js` to `config.js`
2. Edit `config.js` with your actual API keys
3. Never commit `config.js` to Git

### For New Contributors:
1. Get Claude API key from: https://console.anthropic.com/
2. Copy config.example.js to config.js
3. Add your API key to config.js

The system will automatically load API keys from config.js if available.