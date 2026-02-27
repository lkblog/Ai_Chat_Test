const logger = require('../utils/logger');
const { response } = require('../utils/response');

/**
 * 全局错误处理中间件
 */
function errorHandler(err, req, res, next) {
  logger.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    body: req.body
  });

  // 数据库错误
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(400).json(response.error('数据已存在', 400));
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json(response.error('关联数据不存在', 400));
  }

  // 验证错误
  if (err.name === 'ValidationError') {
    return res.status(400).json(response.error(err.message, 400));
  }

  // JWT错误
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json(response.error('无效的令牌', 401));
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json(response.error('令牌已过期', 401));
  }

  // 自定义API错误
  if (err.statusCode) {
    return res.status(err.statusCode).json(response.error(err.message, err.statusCode));
  }

  // 默认服务器错误
  const statusCode = err.status || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? '服务器内部错误' 
    : err.message;

  res.status(statusCode).json(response.error(message, statusCode));
}

/**
 * 自定义API错误类
 */
class ApiError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'ApiError';
  }

  static badRequest(message = '请求参数错误') {
    return new ApiError(message, 400);
  }

  static unauthorized(message = '未授权') {
    return new ApiError(message, 401);
  }

  static forbidden(message = '禁止访问') {
    return new ApiError(message, 403);
  }

  static notFound(message = '资源不存在') {
    return new ApiError(message, 404);
  }

  static conflict(message = '资源冲突') {
    return new ApiError(message, 409);
  }

  static internal(message = '服务器内部错误') {
    return new ApiError(message, 500);
  }
}

module.exports = errorHandler;
module.exports.ApiError = ApiError;
