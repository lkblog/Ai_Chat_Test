const express = require('express');
const { param } = require('express-validator');
const userController = require('../controllers/userController');
const { authMiddleware } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

// 所有用户路由都需要认证
router.use(authMiddleware);

// 获取用户列表
router.get('/', userController.getUsers);

// 获取用户信息
router.get('/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('用户ID必须是正整数'),
    validate
  ],
  userController.getUserById
);

// 删除用户
router.delete('/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('用户ID必须是正整数'),
    validate
  ],
  userController.deleteUser
);

module.exports = router;
