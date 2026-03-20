const pool = require('../config/db');

const Driver = {
  async findAll({ limit, offset, status, search }) {
    let query = 'SELECT * FROM drivers WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (status) {
      query += ` AND status = $${paramIdx++}`;
      params.push(status);
    }
    if (search) {
      query += ` AND (name ILIKE $${paramIdx} OR license_number ILIKE $${paramIdx})`;
      params.push(`%${search}%`);
      paramIdx++;
    }

    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*)');
    const { rows: countRows } = await pool.query(countQuery, params);
    const total = parseInt(countRows[0].count);

    query += ` ORDER BY created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx}`;
    params.push(limit, offset);
    const { rows } = await pool.query(query, params);

    return { rows, total };
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM drivers WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async create(data) {
    const { rows } = await pool.query(
      `INSERT INTO drivers (name, email, phone, license_number, license_expiry, status, safety_score)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [data.name, data.email, data.phone, data.licenseNumber,
       data.licenseExpiry, data.status || 'OFF_DUTY', data.safetyScore || 100]
    );
    return rows[0];
  },

  async update(id, data) {
    const fields = [];
    const params = [];
    let paramIdx = 1;

    const allowedFields = {
      name: 'name', email: 'email', phone: 'phone',
      licenseNumber: 'license_number', licenseExpiry: 'license_expiry',
      safetyScore: 'safety_score',
    };

    for (const [key, column] of Object.entries(allowedFields)) {
      if (data[key] !== undefined) {
        fields.push(`${column} = $${paramIdx++}`);
        params.push(data[key]);
      }
    }

    if (fields.length === 0) return this.findById(id);

    params.push(id);
    const { rows } = await pool.query(
      `UPDATE drivers SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      params
    );
    return rows[0] || null;
  },

  async updateStatus(id, status) {
    const { rows } = await pool.query(
      'UPDATE drivers SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    return rows[0] || null;
  },

  async incrementTrips(id, distance) {
    const { rows } = await pool.query(
      `UPDATE drivers SET total_trips = total_trips + 1, total_distance = total_distance + $1
       WHERE id = $2 RETURNING *`,
      [distance || 0, id]
    );
    return rows[0] || null;
  },

  async delete(id) {
    const { rows } = await pool.query(
      'DELETE FROM drivers WHERE id = $1 RETURNING id',
      [id]
    );
    return rows[0] || null;
  },

  async getStatusCounts() {
    const { rows } = await pool.query(
      'SELECT status, COUNT(*) as count FROM drivers GROUP BY status'
    );
    return rows;
  },

  async getExpiringLicenses(days = 30) {
    const { rows } = await pool.query(
      `SELECT * FROM drivers WHERE license_expiry <= CURRENT_DATE + $1 * INTERVAL '1 day'
       AND license_expiry >= CURRENT_DATE ORDER BY license_expiry ASC`,
      [days]
    );
    return rows;
  },
};

module.exports = Driver;
