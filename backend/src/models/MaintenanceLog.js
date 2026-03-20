const pool = require('../config/db');

const MaintenanceLog = {
  async findAll({ limit, offset, vehicleId, maintenanceType, status }) {
    let query = `
      SELECT ml.*, v.model as vehicle_model, v.license_plate
      FROM maintenance_logs ml
      JOIN vehicles v ON ml.vehicle_id = v.id
      WHERE 1=1
    `;
    const params = [];
    let paramIdx = 1;

    if (vehicleId) {
      query += ` AND ml.vehicle_id = $${paramIdx++}`;
      params.push(vehicleId);
    }
    if (maintenanceType) {
      query += ` AND ml.maintenance_type = $${paramIdx++}`;
      params.push(maintenanceType);
    }
    if (status) {
      query += ` AND ml.status = $${paramIdx++}`;
      params.push(status);
    }

    const countQuery = query.replace(/SELECT ml\.\*.*FROM/, 'SELECT COUNT(*) FROM');
    const { rows: countRows } = await pool.query(countQuery, params);
    const total = parseInt(countRows[0].count);

    query += ` ORDER BY ml.created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx}`;
    params.push(limit, offset);
    const { rows } = await pool.query(query, params);

    return { rows, total };
  },

  async findById(id) {
    const { rows } = await pool.query(
      `SELECT ml.*, v.model as vehicle_model, v.license_plate
       FROM maintenance_logs ml
       JOIN vehicles v ON ml.vehicle_id = v.id
       WHERE ml.id = $1`,
      [id]
    );
    return rows[0] || null;
  },

  async create(data) {
    const { rows } = await pool.query(
      `INSERT INTO maintenance_logs (vehicle_id, maintenance_type, description, cost, odometer_at_service, scheduled_date, technician, parts_replaced, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [data.vehicleId, data.maintenanceType || 'preventive', data.description,
       data.cost || 0, data.odometerAtService, data.scheduledDate,
       data.technician, data.partsReplaced, data.status || 'in_progress']
    );
    return rows[0];
  },

  async update(id, data) {
    const fields = [];
    const params = [];
    let paramIdx = 1;

    const allowedFields = {
      description: 'description', cost: 'cost', technician: 'technician',
      partsReplaced: 'parts_replaced', scheduledDate: 'scheduled_date',
      completedDate: 'completed_date', status: 'status',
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
      `UPDATE maintenance_logs SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      params
    );
    return rows[0] || null;
  },

  async delete(id) {
    const { rows } = await pool.query(
      'DELETE FROM maintenance_logs WHERE id = $1 RETURNING id',
      [id]
    );
    return rows[0] || null;
  },

  async getPendingCount() {
    const { rows } = await pool.query(
      "SELECT COUNT(*) FROM maintenance_logs WHERE status IN ('pending', 'in_progress')"
    );
    return parseInt(rows[0].count);
  },

  async getTotalCost(vehicleId) {
    let query = 'SELECT COALESCE(SUM(cost), 0) as total FROM maintenance_logs';
    const params = [];
    if (vehicleId) {
      query += ' WHERE vehicle_id = $1';
      params.push(vehicleId);
    }
    const { rows } = await pool.query(query, params);
    return parseFloat(rows[0].total);
  },
};

module.exports = MaintenanceLog;
