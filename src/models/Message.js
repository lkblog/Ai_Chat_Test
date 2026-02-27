const { pool } = require('../config/database');

class Message {
  static async create({ chatId, role, content }) {
    const [result] = await pool.execute(
      'INSERT INTO messages (chat_id, role, content) VALUES (?, ?, ?)',
      [chatId, role, content]
    );
    return this.findById(result.insertId);
  }

  static async findById(id) {
    const [rows] = await pool.execute(
      'SELECT * FROM messages WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }

  static async findByChatId(chatId, limit = 50, offset = 0) {
    const safeLimit = Math.max(1, parseInt(limit) || 50);
    const safeOffset = Math.max(0, parseInt(offset) || 0);
    const [rows] = await pool.query(
      'SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at ASC LIMIT ? OFFSET ?',
      [parseInt(chatId), safeLimit, safeOffset]
    );
    return rows;
  }

  static async deleteByChatId(chatId) {
    await pool.execute('DELETE FROM messages WHERE chat_id = ?', [parseInt(chatId)]);
    return true;
  }

  static async countByChatId(chatId) {
    const [rows] = await pool.execute(
      'SELECT COUNT(*) as total FROM messages WHERE chat_id = ?',
      [parseInt(chatId)]
    );
    return rows[0].total;
  }

  static async getRecentMessages(chatId, limit = 20) {
    const safeLimit = Math.max(1, parseInt(limit) || 20);
    const [rows] = await pool.query(
      `SELECT role, content FROM messages 
       WHERE chat_id = ? 
       ORDER BY created_at DESC 
       LIMIT ?`,
      [parseInt(chatId), safeLimit]
    );
    return rows.reverse();
  }
}

module.exports = Message;
