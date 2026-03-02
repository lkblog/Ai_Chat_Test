const express = require('express');
const authRoutes = require('./auth');
const chatRoutes = require('./chat');
const userRoutes = require('./user');
const { initDatabase } = require('../config/database');

const router = express.Router();

// 初始化数据库（首次访问时自动创建表）
router.use(async (req, res, next) => {
  try {
    await initDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

// API路由
router.use('/auth', authRoutes);
router.use('/chats', chatRoutes);
router.use('/users', userRoutes);

// API信息
router.get('/', (req, res) => {
  res.json({
    name: 'AI Chat API',
    version: '1.0.0',
    endpoints: {
      auth: {
        'POST /api/auth/register': '用户注册',
        'POST /api/auth/login': '用户登录',
        'GET /api/auth/me': '获取当前用户信息',
        'PUT /api/auth/profile': '更新用户信息',
        'PUT /api/auth/password': '修改密码'
      },
      chats: {
        'POST /api/chats': '创建新对话',
        'GET /api/chats': '获取对话列表',
        'POST /api/chats/polish': '润色用户输入的消息',
        'GET /api/chats/:id': '获取对话详情',
        'PUT /api/chats/:id': '更新对话',
        'DELETE /api/chats/:id': '删除对话',
        'POST /api/chats/:id/messages': '发送消息',
        'GET /api/chats/:id/messages': '获取消息列表'
      },
      users: {
        'GET /api/users': '获取用户列表',
        'GET /api/users/:id': '获取用户信息',
        'DELETE /api/users/:id': '删除用户'
      }
    }
  });
});

module.exports = router;
