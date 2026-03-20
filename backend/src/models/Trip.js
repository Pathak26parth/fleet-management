const pool = require('../config/db');

const Trip = {
  async findAll({ limit, offset, status, vehicleId, driverId }) {
    let query = `
      SELECT t.*, v.model as vehicle_model, v.license_plate, d.name as driver_name
      FROM trips t
      JOIN vehicles v ON t.vehicle_id = v.id
      JOIN drivers d ON t.driver_id = d.id
      WHERE 1=1
    `;
    const params = [];
    let paramIdx = 1;

    if (status) {
      query += ` AND t.status = $${paramIdx++}`;
      params.push(status);
    }
    if (vehicleId) {
      query += ` AND t.vehicle_id = $${paramIdx++}`;
      params.push(vehicleId);
    }
    if (driverId) {
      query += ` AND t.driver_id = $${paramIdx++}`;
      params.push(driverId);
    }

    const countQuery = query.replace(/SELECT t\.\*.*FROM/, 'SELECT COUNT(*) FROM');
    const { rows: countRows } = await pool.query(countQuery, params);
    const total = parseInt(countRows[0].count);

    query += ` ORDER BY t.created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx}`;
    params.push(limit, offset);
    const { rows } = await pool.query(query, params);

    return { rows, total };
  },

  async findById(id) {
    const { rows } = await pool.query(
      `SELECT t.*, v.model as vehicle_model, v.license_plate, v.capacity as vehicle_capacity,
              d.name as driver_name, d.license_number as driver_license
       FROM trips t
       JOIN vehicles v ON t.vehicle_id = v.id
       JOIN drivers d ON t.driver_id = d.id
       WHERE t.id = $1`,
      [id]
    );
    return rows[0] || null;
  },

  async create(data) {
    const { rows } = await pool.query(
      `INSERT INTO trips (vehicle_id, driver_id, origin, destination, cargo_weight, cargo_description, distance, status, start_time, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [data.vehicleId, data.driverId, data.origin, data.destination,
       data.cargoWeight, data.cargoDescription, data.distance || 0,
       data.status || 'DRAFT', data.startTime, data.notes, data.createdBy]
    );
    return rows[0];
  },

  async updateStatus(id, status, endTime) {
    let query = 'UPDATE trips SET status = $1';
    const params = [status];
    let paramIdx = 2;

    if (endTime) {
      query += `, end_time = $${paramIdx++}`;
      params.push(endTime);
    }

    params.push(id);
    query += ` WHERE id = $${paramIdx} RETURNING *`;

    const { rows } = await pool.query(query, params);
    return rows[0] || null;
  },

  async update(id, data) {
    const fields = [];
    const params = [];
    let paramIdx = 1;

    const allowedFields = {
      origin: 'origin', destination: 'destination',
      cargoWeight: 'cargo_weight', cargoDescription: 'cargo_description',
      distance: 'distance', notes: 'notes', startTime: 'start_time',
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
      `UPDATE trips SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      params
    );
    return rows[0] || null;
  },

  async delete(id) {
    const { rows } = await pool.query(
      'DELETE FROM trips WHERE id = $1 RETURNING id',
      [id]
    );
    return rows[0] || null;
  },

  async getStatusCounts() {
    const { rows } = await pool.query(
      'SELECT status, COUNT(*) as count FROM trips GROUP BY status'
    );
    return rows;
  },

  async getRecentTrips(limit = 10) {
    const { rows } = await pool.query(
      `SELECT t.*, v.model as vehicle_model, v.license_plate, d.name as driver_name
       FROM trips t
       JOIN vehicles v ON t.vehicle_id = v.id
       JOIN drivers d ON t.driver_id = d.id
       ORDER BY t.created_at DESC LIMIT $1`,
      [limit]
    );
    return rows;
  },
};

module.exports = Trip;
