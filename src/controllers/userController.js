const User = require('../models/User');
const { response } = require('../utils/response');
const { ApiError } = require('../middlewares/errorHandler');

/**
 * 获取用户列表（管理员功能）
 */
async function getUsers(req, res, next) {
  try {
    // 简单实现，实际项目需要添加管理员权限验证
    res.json(response.success([], '功能暂未开放'));
  } catch (error) {
    next(error);
  }
}

/**
 * 根据ID获取用户信息
 */
async function getUserById(req, res, next) {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id);
    if (!user) {
      throw ApiError.notFound('用户不存在');
    }

    res.json(response.success(user));
  } catch (error) {
    next(error);
  }
}

/**
 * 删除用户
 */
async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;

    // 只能删除自己的账号
    if (parseInt(id) !== req.userId) {
      throw ApiError.forbidden('无权删除其他用户');
    }

    await User.delete(id);
    res.json(response.success(null, '账号已删除'));
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getUsers,
  getUserById,
  deleteUser
};
