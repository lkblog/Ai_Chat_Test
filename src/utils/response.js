/**
 * 统一响应格式工具
 */
const response = {
  /**
   * 成功响应
   */
  success(data = null, message = '操作成功') {
    return {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * 错误响应
   */
  error(message = '操作失败', code = 500, errors = null) {
    const result = {
      success: false,
      message,
      code,
      timestamp: new Date().toISOString()
    };
    
    if (errors) {
      result.errors = errors;
    }
    
    return result;
  },

  /**
   * 分页响应
   */
  paginate(list, total, page, pageSize) {
    return {
      success: true,
      message: '获取成功',
      data: {
        list,
        pagination: {
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          totalPages: Math.ceil(total / pageSize)
        }
      },
      timestamp: new Date().toISOString()
    };
  }
};

module.exports = { response };
