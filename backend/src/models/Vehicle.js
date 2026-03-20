const pool = require('../config/db');

const Vehicle = {
  async findAll({ limit, offset, status, vehicleType, region, search }) {
    let query = 'SELECT * FROM vehicles WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (status) {
      query += ` AND status = $${paramIdx++}`;
      params.push(status);
    }
    if (vehicleType) {
      query += ` AND vehicle_type = $${paramIdx++}`;
      params.push(vehicleType);
    }
    if (region) {
      query += ` AND region = $${paramIdx++}`;
      params.push(region);
    }
    if (search) {
      query += ` AND (model ILIKE $${paramIdx} OR license_plate ILIKE $${paramIdx})`;
      params.push(`%${search}%`);
      paramIdx++;
    }

    // Count query
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*)');
    const { rows: countRows } = await pool.query(countQuery, params);
    const total = parseInt(countRows[0].count);

    // Data query with pagination
    query += ` ORDER BY created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx}`;
    params.push(limit, offset);
    const { rows } = await pool.query(query, params);

    return { rows, total };
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM vehicles WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async findByLicensePlate(licensePlate) {
    const { rows } = await pool.query(
      'SELECT * FROM vehicles WHERE license_plate = $1',
      [licensePlate]
    );
    return rows[0] || null;
  },

  async create(data) {
    const { rows } = await pool.query(
      `INSERT INTO vehicles (model, license_plate, capacity, odometer, vehicle_type, region, year, fuel_type, acquisition_cost)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [data.model, data.licensePlate, data.capacity, data.odometer || 0,
       data.vehicleType || 'truck', data.region, data.year, data.fuelType || 'diesel',
       data.acquisitionCost || 0]
    );
    return rows[0];
  },

  async update(id, data) {
    const fields = [];
    const params = [];
    let paramIdx = 1;

    const allowedFields = {
      model: 'model', licensePlate: 'license_plate', capacity: 'capacity',
      odometer: 'odometer', vehicleType: 'vehicle_type', region: 'region',
      year: 'year', fuelType: 'fuel_type', acquisitionCost: 'acquisition_cost',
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
      `UPDATE vehicles SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      params
    );
    return rows[0] || null;
  },

  async updateStatus(id, status) {
    const { rows } = await pool.query(
      'UPDATE vehicles SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    return rows[0] || null;
  },

  async updateOdometer(id, odometer) {
    const { rows } = await pool.query(
      'UPDATE vehicles SET odometer = $1 WHERE id = $2 RETURNING *',
      [odometer, id]
    );
    return rows[0] || null;
  },

  async delete(id) {
    const { rows } = await pool.query(
      'DELETE FROM vehicles WHERE id = $1 RETURNING id',
      [id]
    );
    return rows[0] || null;
  },

  async getStatusCounts() {
    const { rows } = await pool.query(
      `SELECT status, COUNT(*) as count FROM vehicles GROUP BY status`
    );
    return rows;
  },

  async getByType() {
    const { rows } = await pool.query(
      `SELECT vehicle_type, COUNT(*) as count FROM vehicles GROUP BY vehicle_type`
    );
    return rows;
  },
};

module.exports = Vehicle;
