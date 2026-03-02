const express = require('express');
const { body, param, query } = require('express-validator');
const chatController = require('../controllers/chatController');
const { authMiddleware } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

// 所有聊天路由都需要认证
router.use(authMiddleware);

// 创建新对话
router.post('/',
  [
    body('title').optional().isLength({ max: 255 }).withMessage('标题不能超过255个字符'),
    validate
  ],
  chatController.createChat
);

// 获取对话列表
router.get('/',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('页码必须是正整数'),
    query('pageSize').optional().isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
    validate
  ],
  chatController.getChats
);

// 润色消息
router.post('/polish',
  [
    body('content').notEmpty().withMessage('消息内容不能为空')
      .isLength({ max: 10000 }).withMessage('消息内容不能超过10000个字符'),
    validate
  ],
  chatController.polishMessage
);

// 获取对话详情
router.get('/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('对话ID必须是正整数'),
    validate
  ],
  chatController.getChatById
);

// 更新对话
router.put('/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('对话ID必须是正整数'),
    body('title').optional().isLength({ max: 255 }).withMessage('标题不能超过255个字符'),
    validate
  ],
  chatController.updateChat
);

// 删除对话
router.delete('/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('对话ID必须是正整数'),
    validate
  ],
  chatController.deleteChat
);

// 发送消息
router.post('/:id/messages',
  [
    param('id').isInt({ min: 1 }).withMessage('对话ID必须是正整数'),
    body('content').notEmpty().withMessage('消息内容不能为空')
      .isLength({ max: 10000 }).withMessage('消息内容不能超过10000个字符'),
    validate
  ],
  chatController.sendMessage
);

// 发送消息 - 流式响应 (SSE)
router.post('/:id/messages/stream',
  [
    param('id').isInt({ min: 1 }).withMessage('对话ID必须是正整数'),
    body('content').notEmpty().withMessage('消息内容不能为空')
      .isLength({ max: 10000 }).withMessage('消息内容不能超过10000个字符'),
    validate
  ],
  chatController.sendMessageStream
);

// 获取消息列表
router.get('/:id/messages',
  [
    param('id').isInt({ min: 1 }).withMessage('对话ID必须是正整数'),
    query('page').optional().isInt({ min: 1 }).withMessage('页码必须是正整数'),
    query('pageSize').optional().isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间'),
    validate
  ],
  chatController.getMessages
);

module.exports = router;
