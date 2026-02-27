const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middlewares/auth');
const { validate, rules } = require('../middlewares/validate');

const router = express.Router();

// 注册
router.post('/register',
  [
    body('username').notEmpty().withMessage('用户名不能为空')
      .isLength({ min: 3, max: 50 }).withMessage('用户名长度必须在3-50个字符之间'),
    body('email').isEmail().withMessage('邮箱格式不正确'),
    body('password').isLength({ min: 6 }).withMessage('密码长度至少6个字符'),
    validate
  ],
  authController.register
);

// 登录
router.post('/login',
  [
    body('username').notEmpty().withMessage('用户名不能为空'),
    body('password').notEmpty().withMessage('密码不能为空'),
    validate
  ],
  authController.login
);

// 获取当前用户信息
router.get('/me', authMiddleware, authController.getCurrentUser);

// 更新用户信息
router.put('/profile', 
  authMiddleware,
  [
    body('avatar').optional().isURL().withMessage('头像必须是有效的URL'),
    validate
  ],
  authController.updateProfile
);

// 修改密码
router.put('/password',
  authMiddleware,
  [
    body('oldPassword').notEmpty().withMessage('原密码不能为空'),
    body('newPassword').isLength({ min: 6 }).withMessage('新密码长度至少6个字符'),
    validate
  ],
  authController.changePassword
);

module.exports = router;
