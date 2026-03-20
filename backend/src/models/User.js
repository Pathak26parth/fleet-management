const pool = require('../config/db');

const User = {
  async findByEmail(email) {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const { rows } = await pool.query(
      'SELECT id, email, first_name, last_name, role, is_active, created_at FROM users WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  },

  async create({ email, passwordHash, firstName, lastName, role }) {
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, first_name, last_name, role, created_at`,
      [email, passwordHash, firstName, lastName, role || 'dispatcher']
    );
    return rows[0];
  },

  async updateRefreshToken(id, token) {
    await pool.query(
      'UPDATE users SET refresh_token = $1 WHERE id = $2',
      [token, id]
    );
  },

  async findByRefreshToken(token) {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE refresh_token = $1',
      [token]
    );
    return rows[0] || null;
  },

  async setResetToken(email, token, expires) {
    const { rows } = await pool.query(
      `UPDATE users SET reset_password_token = $1, reset_password_expires = $2
       WHERE email = $3 RETURNING id`,
      [token, expires, email]
    );
    return rows[0] || null;
  },

  async findByResetToken(token) {
    const { rows } = await pool.query(
      `SELECT * FROM users WHERE reset_password_token = $1 AND reset_password_expires > NOW()`,
      [token]
    );
    return rows[0] || null;
  },

  async updatePassword(id, passwordHash) {
    await pool.query(
      `UPDATE users SET password_hash = $1, reset_password_token = NULL, reset_password_expires = NULL
       WHERE id = $2`,
      [passwordHash, id]
    );
  },

  async findAll({ limit, offset }) {
    const { rows } = await pool.query(
      `SELECT id, email, first_name, last_name, role, is_active, created_at
       FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    const { rows: countRows } = await pool.query('SELECT COUNT(*) FROM users');
    return { rows, total: parseInt(countRows[0].count) };
  },
};

module.exports = User;
