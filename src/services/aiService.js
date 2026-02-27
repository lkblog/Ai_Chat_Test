const axios = require('axios');
const aiConfig = require('../config/ai');
const logger = require('../utils/logger');

class AIService {
  constructor() {
    this.client = axios.create({
      baseURL: aiConfig.baseUrl,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${aiConfig.apiKey}`
      },
      timeout: 60000
    });
  }

  /**
   * 发送聊天消息
   * @param {Array} messages - 消息历史
   * @param {Object} options - 可选配置
   */
  async chat(messages, options = {}) {
    try {
      const response = await this.client.post('/chat/completions', {
        model: options.model || aiConfig.model,
        messages,
        max_tokens: options.maxTokens || aiConfig.maxTokens,
        temperature: options.temperature || aiConfig.temperature,
        stream: false
      });

      return {
        success: true,
        content: response.data.choices[0].message.content,
        usage: response.data.usage
      };
    } catch (error) {
      logger.error('AI服务调用失败:', error.response?.data || error.message);
      
      if (error.response) {
        return {
          success: false,
          error: error.response.data.error?.message || 'AI服务请求失败',
          code: error.response.status
        };
      }
      
      return {
        success: false,
        error: error.message || 'AI服务连接失败'
      };
    }
  }

  /**
   * 流式聊天（返回SSE流）
   */
  async chatStream(messages, options = {}) {
    try {
      const response = await this.client.post('/chat/completions', {
        model: options.model || aiConfig.model,
        messages,
        max_tokens: options.maxTokens || aiConfig.maxTokens,
        temperature: options.temperature || aiConfig.temperature,
        stream: true
      }, {
        responseType: 'stream'
      });

      return {
        success: true,
        stream: response.data
      };
    } catch (error) {
      logger.error('AI流式服务调用失败:', error.message);
      return {
        success: false,
        error: error.message || 'AI服务连接失败'
      };
    }
  }

  /**
   * 测试AI服务连接
   */
  async testConnection() {
    try {
      const result = await this.chat([
        { role: 'user', content: 'Hello' }
      ]);
      return result.success;
    } catch (error) {
      return false;
    }
  }
}

module.exports = new AIService();
