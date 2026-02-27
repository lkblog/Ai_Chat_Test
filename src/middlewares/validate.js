const { validationResult } = require('express-validator');
const { response } = require('../utils/response');

/**
 * 验证结果处理中间件
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => ({
      field: err.path,
      message: err.msg
    }));
    
    return res.status(400).json(response.error('验证失败', 400, errorMessages));
  }
  
  next();
}

/**
 * 常用验证规则
 */
const rules = {
  username: {
    notEmpty: { errorMessage: '用户名不能为空' },
    isLength: {
      options: { min: 3, max: 50 },
      errorMessage: '用户名长度必须在3-50个字符之间'
    },
    matches: {
      options: /^[a-zA-Z0-9_]+$/,
      errorMessage: '用户名只能包含字母、数字和下划线'
    }
  },
  email: {
    notEmpty: { errorMessage: '邮箱不能为空' },
    isEmail: { errorMessage: '邮箱格式不正确' }
  },
  password: {
    notEmpty: { errorMessage: '密码不能为空' },
    isLength: {
      options: { min: 6, max: 100 },
      errorMessage: '密码长度必须在6-100个字符之间'
    }
  },
  chatId: {
    notEmpty: { errorMessage: '对话ID不能为空' },
    isInt: {
      options: { min: 1 },
      errorMessage: '对话ID必须是正整数'
    }
  },
  content: {
    notEmpty: { errorMessage: '消息内容不能为空' },
    isLength: {
      options: { max: 10000 },
      errorMessage: '消息内容不能超过10000个字符'
    }
  }
};

module.exports = {
  validate,
  rules
};
