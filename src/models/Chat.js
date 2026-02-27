const { pool } = require('../config/database');

class Chat {
  static async create({ userId, title = '新对话' }) {
    if (!userId || isNaN(parseInt(userId))) {
      throw new Error('Invalid userId passed to Chat.create');
    }
    const [result] = await pool.execute(
      'INSERT INTO chats (user_id, title) VALUES (?, ?)',
      [parseInt(userId), title]
    );
    return this.findById(result.insertId);
  }

  static async findById(id) {
    if (!id || isNaN(parseInt(id))) {
      return null;
    }
    const [rows] = await pool.execute(
      `SELECT c.*, 
        (SELECT COUNT(*) FROM messages WHERE chat_id = c.id) as message_count
      FROM chats c WHERE c.id = ?`,
      [parseInt(id)]
    );
    return rows[0] || null;
  }

  static async findByUserId(userId, limit = 20, offset = 0) {
    if (!userId || isNaN(parseInt(userId))) {
      throw new Error('Invalid userId passed to Chat.findByUserId');
    }
    // 确保 limit 和 offset 是有效的正整数
    const safeLimit = Math.max(1, parseInt(limit) || 20);
    const safeOffset = Math.max(0, parseInt(offset) || 0);

    const [rows] = await pool.query(
      `SELECT c.*, 
        (SELECT COUNT(*) FROM messages WHERE chat_id = c.id) as message_count
      FROM chats c 
      WHERE c.user_id = ? 
      ORDER BY c.updated_at DESC 
      LIMIT ? OFFSET ?`,
      [parseInt(userId), safeLimit, safeOffset]
    );
    return rows;
  }

  static async update(id, updates) {
    const fields = [];
    const values = [];
    
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(updates[key]);
      }
    });
    
    if (fields.length === 0) return this.findById(id);
    
    values.push(parseInt(id));
    await pool.execute(
      `UPDATE chats SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
    return this.findById(id);
  }

  static async delete(id) {
    await pool.execute('DELETE FROM chats WHERE id = ?', [parseInt(id)]);
    return true;
  }

  static async countByUserId(userId) {
    if (!userId || isNaN(parseInt(userId))) {
      return 0; // Return 0 if userId is invalid
    }
    const [rows] = await pool.execute(
      'SELECT COUNT(*) as total FROM chats WHERE user_id = ?',
      [parseInt(userId)]
    );
    return rows[0].total;
  }
}

module.exports = Chat;
