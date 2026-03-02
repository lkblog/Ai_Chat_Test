const Chat = require('../models/Chat');
const Message = require('../models/Message');
const aiService = require('../services/aiService');
const { response } = require('../utils/response');
const { ApiError } = require('../middlewares/errorHandler');

/**
 * 创建新对话
 */
async function createChat(req, res, next) {
  try {
    const { title } = req.body;
    
    const chat = await Chat.create({
      userId: req.userId,
      title: title || '新对话'
    });

    res.status(201).json(response.success(chat, '对话创建成功'));
  } catch (error) {
    next(error);
  }
}

/**
 * 获取对话列表
 */
async function getChats(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const pageSize = Math.max(1, parseInt(req.query.pageSize) || 20);
    const offset = (page - 1) * pageSize;

    const [chats, total] = await Promise.all([
      Chat.findByUserId(req.userId, pageSize, offset),
      Chat.countByUserId(req.userId)
    ]);

    res.json(response.paginate(chats, total, page, pageSize));
  } catch (error) {
    next(error);
  }
}

/**
 * 获取对话详情（包含消息）
 */
async function getChatById(req, res, next) {
  try {
    const { id } = req.params;
    const chat = await Chat.findById(id);

    if (!chat) {
      throw ApiError.notFound('对话不存在');
    }

    // 验证所有权
    if (chat.user_id !== req.userId) {
      throw ApiError.forbidden('无权访问此对话');
    }

    // 获取消息
    const messages = await Message.findByChatId(id);

    res.json(response.success({ ...chat, messages }));
  } catch (error) {
    next(error);
  }
}

/**
 * 更新对话
 */
async function updateChat(req, res, next) {
  try {
    const { id } = req.params;
    const { title } = req.body;

    const chat = await Chat.findById(id);
    if (!chat) {
      throw ApiError.notFound('对话不存在');
    }

    if (chat.user_id !== req.userId) {
      throw ApiError.forbidden('无权修改此对话');
    }

    const updatedChat = await Chat.update(id, { title });
    res.json(response.success(updatedChat, '更新成功'));
  } catch (error) {
    next(error);
  }
}

/**
 * 删除对话
 */
async function deleteChat(req, res, next) {
  try {
    const { id } = req.params;

    const chat = await Chat.findById(id);
    if (!chat) {
      throw ApiError.notFound('对话不存在');
    }

    if (chat.user_id !== req.userId) {
      throw ApiError.forbidden('无权删除此对话');
    }

    await Chat.delete(id);
    res.json(response.success(null, '删除成功'));
  } catch (error) {
    next(error);
  }
}

/**
 * 发送消息并获取AI回复
 */
async function sendMessage(req, res, next) {
  try {
    const { id } = req.params;
    const { content } = req.body;

    // 验证对话存在且属于当前用户
    const chat = await Chat.findById(id);
    if (!chat) {
      throw ApiError.notFound('对话不存在');
    }

    if (chat.user_id !== req.userId) {
      throw ApiError.forbidden('无权访问此对话');
    }

    // 保存用户消息
    const userMessage = await Message.create({
      chatId: id,
      role: 'user',
      content
    });

    // 获取历史消息作为上下文
    const history = await Message.getRecentMessages(id, 20);
    
    // 构建AI请求消息
    const aiMessages = history.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    // 调用AI服务
    const aiResult = await aiService.chat(aiMessages);

    if (!aiResult.success) {
      throw ApiError.internal(aiResult.error || 'AI服务暂时不可用');
    }

    // 保存AI回复
    const assistantMessage = await Message.create({
      chatId: id,
      role: 'assistant',
      content: aiResult.content
    });

    // 更新对话时间
    await Chat.update(id, { title: chat.title });

    res.json(response.success({
      userMessage,
      assistantMessage
    }, '消息发送成功'));
  } catch (error) {
    next(error);
  }
}

/**
 * 获取对话消息列表
 */
async function getMessages(req, res, next) {
  try {
    const { id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const offset = (page - 1) * pageSize;

    // 验证对话所有权
    const chat = await Chat.findById(id);
    if (!chat) {
      throw ApiError.notFound('对话不存在');
    }

    if (chat.user_id !== req.userId) {
      throw ApiError.forbidden('无权访问此对话');
    }

    const [messages, total] = await Promise.all([
      Message.findByChatId(id, pageSize, offset),
      Message.countByChatId(id)
    ]);

    res.json(response.paginate(messages, total, page, pageSize));
  } catch (error) {
    next(error);
  }
}

/**
 * 发送消息并获取AI流式回复 (SSE)
 */
async function sendMessageStream(req, res, next) {
  const { id } = req.params;
  const { content } = req.body;

  try {
    // 验证对话存在且属于当前用户
    const chat = await Chat.findById(id);
    if (!chat) {
      throw ApiError.notFound('对话不存在');
    }

    if (chat.user_id !== req.userId) {
      throw ApiError.forbidden('无权访问此对话');
    }

    // 保存用户消息
    const userMessage = await Message.create({
      chatId: id,
      role: 'user',
      content
    });

    // 获取历史消息作为上下文
    const history = await Message.getRecentMessages(id, 20);

    // 构建AI请求消息
    const aiMessages = history.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    // 设置SSE响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    // 发送用户消息ID
    res.write(`event: userMessage\n`);
    res.write(`data: ${JSON.stringify({ messageId: userMessage.id })}\n\n`);

    // 调用AI流式服务
    const aiResult = await aiService.chatStream(aiMessages);

    if (!aiResult.success) {
      res.write(`event: error\n`);
      res.write(`data: ${JSON.stringify({ error: aiResult.error || 'AI服务暂时不可用' })}\n\n`);
      res.end();
      return;
    }

    let fullContent = '';
    let isStreamEnded = false;
    const stream = aiResult.stream;

    // 处理流数据
    stream.on('data', (chunk) => {
      const lines = chunk.toString().split('\n');

      for (const line of lines) {
        if (line.trim() === '') continue;
        if (line.trim() === 'data: [DONE]') {
          // AI 流结束标记，发送 done 事件
          isStreamEnded = true;
          res.write(`event: done\n`);
          res.write(`data: ${JSON.stringify({ content: fullContent })}\n\n`);
          return;
        }

        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            const delta = data.choices?.[0]?.delta?.content || '';

            if (delta) {
              fullContent += delta;
              res.write(`event: message\n`);
              res.write(`data: ${JSON.stringify({
                delta,
                content: fullContent
              })}\n\n`);
            }
          } catch (e) {
            // 忽略解析错误
          }
        }
      }
    });

    // 流结束处理 - 保存数据库并发送 complete 事件
    stream.on('end', async () => {
      // 保存AI回复到数据库
      try {
        const assistantMessage = await Message.create({
          chatId: id,
          role: 'assistant',
          content: fullContent
        });

        // 获取对话消息总数，判断是否是新对话（只有2条消息：用户消息+AI回复）
        const messageCount = await Message.countByChatId(id);
        let generatedTitle = null;

        // 如果是新对话，生成标题
        if (messageCount <= 2) {
          try {
            const titleResult = await aiService.chat([
              { role: 'system', content: '你是一个对话标题生成助手。根据用户的问题和AI的回复，生成一个简短的标题（不超过20个字），直接返回标题文字，不要加引号或任何解释。' },
              { role: 'user', content: `用户问题：${content}\nAI回复：${fullContent.substring(0, 200)}...\n请生成标题：` }
            ], { maxTokens: 50 });

            if (titleResult.success) {
              generatedTitle = titleResult.content.trim().replace(/^["']|["']$/g, '');
              // 限制标题长度
              if (generatedTitle.length > 30) {
                generatedTitle = generatedTitle.substring(0, 30);
              }
              // 更新数据库标题
              await Chat.update(id, { title: generatedTitle });
            }
          } catch (titleError) {
            console.error('生成标题失败:', titleError);
            // 标题生成失败不影响主流程
          }
        }

        // 更新对话时间（如果未生成标题，保持原标题）
        if (!generatedTitle) {
          await Chat.update(id, { title: chat.title });
        }

        // 构建 complete 事件数据
        const completeData = {
          messageId: assistantMessage.id,
          content: fullContent
        };
        // 只有新对话才返回 title 字段
        if (generatedTitle) {
          completeData.title = generatedTitle;
        }

        // 发送 complete 事件
        res.write(`event: complete\n`);
        res.write(`data: ${JSON.stringify(completeData)}\n\n`);
      } catch (saveError) {
        console.error('保存AI消息失败:', saveError);
        res.write(`event: error\n`);
        res.write(`data: ${JSON.stringify({ error: '保存消息失败' })}\n\n`);
      }
      res.end();
    });

    // 错误处理
    stream.on('error', (error) => {
      console.error('流式传输错误:', error);
      res.write(`event: error\n`);
      res.write(`data: ${JSON.stringify({ error: '流式传输中断' })}\n\n`);
      res.end();
    });

    // 客户端断开连接处理
    req.on('close', () => {
      if (fullContent) {
        // 客户端断开，但仍保存已生成的内容
        Message.create({
          chatId: id,
          role: 'assistant',
          content: fullContent
        }).catch(err => console.error('保存流式消息失败:', err));
      }
    });

  } catch (error) {
    // 如果已经设置了SSE头，通过SSE发送错误
    if (res.headersSent) {
      res.write(`event: error\n`);
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    } else {
      next(error);
    }
  }
}

/**
 * 润色用户输入的消息
 */
async function polishMessage(req, res, next) {
  try {
    const { content } = req.body;

    if (!content || content.trim() === '') {
      throw ApiError.badRequest('消息内容不能为空');
    }

    // 调用AI服务进行润色
    const aiResult = await aiService.chat([
      {
        role: 'system',
        content: `你是一个专业的文本润色助手。你的任务是对用户的文本进行润色和优化，而不是回答问题或提供解决方案。

润色原则：
1. 保持原意不变，只改进表达方式
2. 修正语法错误和错别字
3. 优化用词，使其更加准确和专业
4. 改善句式结构，使表达更加流畅
5. 保持原文的语气和风格
6. 不要添加新观点或内容
7. 不要回答问题或提供建议
8. 直接返回润色后的文本，不要添加任何解释或说明

示例：
用户输入: "我想问一下这个代码怎么写，因为我不会"
润色后: "请问这个代码应该如何编写？我对此不太熟悉。"

用户输入: "那个，就是，我想了解一下关于这个功能的实现方式"
润色后: "我想了解一下这个功能的实现方式。"

请只返回润色后的文本，不要包含任何其他内容。`
      },
      {
        role: 'user',
        content: `请润色以下文本：\n\n${content}`
      }
    ]);

    if (!aiResult.success) {
      throw ApiError.internal(aiResult.error || 'AI服务暂时不可用');
    }

    res.json(response.success({
      original: content,
      polished: aiResult.content
    }, '润色成功'));
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createChat,
  getChats,
  getChatById,
  updateChat,
  deleteChat,
  sendMessage,
  getMessages,
  sendMessageStream,
  polishMessage
};
