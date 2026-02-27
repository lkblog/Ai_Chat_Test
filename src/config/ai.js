module.exports = {
  apiKey: process.env.AI_API_KEY || '',
  baseUrl: process.env.AI_API_BASE_URL || 'https://api.openai.com/v1',
  model: process.env.AI_MODEL || 'gpt-3.5-turbo',
  maxTokens: parseInt(process.env.AI_MAX_TOKENS) || 2000,
  temperature: parseFloat(process.env.AI_TEMPERATURE) || 0.7
};
