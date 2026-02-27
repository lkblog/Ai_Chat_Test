const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { response } = require('../utils/response');
const { generateToken } = require('../middlewares/auth');
const { ApiError } = require('../middlewares/errorHandler');

/**
 * 用户注册
 */
async function register(req, res, next) {
  try {
    const { username, email, password } = req.body;

    // 检查用户名是否已存在
    const existingUsername = await User.findByUsername(username);
    if (existingUsername) {
      throw ApiError.conflict('用户名已被使用');
    }

    // 检查邮箱是否已存在
    const existingEmail = await User.findByEmail(email);
    if (existingEmail) {
      throw ApiError.conflict('邮箱已被注册');
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 创建用户
    const user = await User.create({
      username,
      email,
      password: hashedPassword
    });

    // 生成令牌
    const token = generateToken(user.id);

    res.status(201).json(response.success({
      user,
      token
    }, '注册成功'));
  } catch (error) {
    next(error);
  }
}

/**
 * 用户登录
 */
async function login(req, res, next) {
  try {
    const { username, password } = req.body;

    // 查找用户
    const user = await User.findByUsername(username);
    if (!user) {
      throw ApiError.unauthorized('用户名或密码错误');
    }

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw ApiError.unauthorized('用户名或密码错误');
    }

    // 生成令牌
    const token = generateToken(user.id);

    // 返回用户信息（不包含密码）
    const { password: _, ...userInfo } = user;

    res.json(response.success({
      user: userInfo,
      token
    }, '登录成功'));
  } catch (error) {
    next(error);
  }
}

/**
 * 获取当前用户信息
 */
async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      throw ApiError.notFound('用户不存在');
    }

    res.json(response.success(user));
  } catch (error) {
    next(error);
  }
}

/**
 * 更新用户信息
 */
async function updateProfile(req, res, next) {
  try {
    const { avatar } = req.body;
    
    const user = await User.update(req.userId, { avatar });
    
    res.json(response.success(user, '更新成功'));
  } catch (error) {
    next(error);
  }
}

/**
 * 修改密码
 */
async function changePassword(req, res, next) {
  try {
    const { oldPassword, newPassword } = req.body;

    const user = await User.findByUsername(req.user.username);
    
    // 验证旧密码
    const isValidPassword = await bcrypt.compare(oldPassword, user.password);
    if (!isValidPassword) {
      throw ApiError.badRequest('原密码错误');
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await User.update(req.userId, { password: hashedPassword });
    
    res.json(response.success(null, '密码修改成功'));
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getCurrentUser,
  updateProfile,
  changePassword
};
