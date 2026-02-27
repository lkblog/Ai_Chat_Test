const { pool, testConnection, initDatabase } = require('../config/database');
const logger = require('../utils/logger');

/**
 * 数据库服务初始化
 */
async function initializeDatabase() {
  try {
    const connected = await testConnection();
    if (!connected) {
      throw new Error('数据库连接失败');
    }
    
    await initDatabase();
    logger.info('数据库初始化完成');
    return true;
  } catch (error) {
    logger.error('数据库初始化失败:', error.message);
    throw error;
  }
}

/**
 * 执行事务
 */
async function transaction(callback) {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  initializeDatabase,
  transaction
};
