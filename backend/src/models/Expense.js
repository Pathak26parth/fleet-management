const pool = require('../config/db');

const Expense = {
  async findAll({ limit, offset, vehicleId, tripId, expenseType, startDate, endDate }) {
    let query = `
      SELECT e.*, v.model as vehicle_model, v.license_plate
      FROM expenses e
      JOIN vehicles v ON e.vehicle_id = v.id
      WHERE 1=1
    `;
    const params = [];
    let paramIdx = 1;

    if (vehicleId) {
      query += ` AND e.vehicle_id = $${paramIdx++}`;
      params.push(vehicleId);
    }
    if (tripId) {
      query += ` AND e.trip_id = $${paramIdx++}`;
      params.push(tripId);
    }
    if (expenseType) {
      query += ` AND e.expense_type = $${paramIdx++}`;
      params.push(expenseType);
    }
    if (startDate) {
      query += ` AND e.expense_date >= $${paramIdx++}`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND e.expense_date <= $${paramIdx++}`;
      params.push(endDate);
    }

    const countQuery = query.replace(/SELECT e\.\*.*FROM/, 'SELECT COUNT(*) FROM');
    const { rows: countRows } = await pool.query(countQuery, params);
    const total = parseInt(countRows[0].count);

    query += ` ORDER BY e.expense_date DESC LIMIT $${paramIdx++} OFFSET $${paramIdx}`;
    params.push(limit, offset);
    const { rows } = await pool.query(query, params);

    return { rows, total };
  },

  async findById(id) {
    const { rows } = await pool.query(
      `SELECT e.*, v.model as vehicle_model, v.license_plate
       FROM expenses e
       JOIN vehicles v ON e.vehicle_id = v.id
       WHERE e.id = $1`,
      [id]
    );
    return rows[0] || null;
  },

  async create(data) {
    const totalCost = (parseFloat(data.fuelCost) || 0) +
                      (parseFloat(data.maintenanceCost) || 0) +
                      (parseFloat(data.otherCost) || 0);

    const { rows } = await pool.query(
      `INSERT INTO expenses (vehicle_id, trip_id, expense_type, fuel_liters, fuel_cost, maintenance_cost, other_cost, total_cost, odometer_reading, expense_date, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [data.vehicleId, data.tripId, data.expenseType || 'fuel',
       data.fuelLiters, data.fuelCost, data.maintenanceCost,
       data.otherCost, totalCost, data.odometerReading,
       data.expenseDate || new Date(), data.notes]
    );
    return rows[0];
  },

  async update(id, data) {
    const fields = [];
    const params = [];
    let paramIdx = 1;

    const allowedFields = {
      fuelLiters: 'fuel_liters', fuelCost: 'fuel_cost',
      maintenanceCost: 'maintenance_cost', otherCost: 'other_cost',
      odometerReading: 'odometer_reading', expenseDate: 'expense_date',
      notes: 'notes', expenseType: 'expense_type',
    };

    for (const [key, column] of Object.entries(allowedFields)) {
      if (data[key] !== undefined) {
        fields.push(`${column} = $${paramIdx++}`);
        params.push(data[key]);
      }
    }

    // Recalculate total_cost if any cost field changed
    if (data.fuelCost !== undefined || data.maintenanceCost !== undefined || data.otherCost !== undefined) {
      const existing = await this.findById(id);
      const fuelCost = parseFloat(data.fuelCost ?? existing.fuel_cost) || 0;
      const maintenanceCost = parseFloat(data.maintenanceCost ?? existing.maintenance_cost) || 0;
      const otherCost = parseFloat(data.otherCost ?? existing.other_cost) || 0;
      fields.push(`total_cost = $${paramIdx++}`);
      params.push(fuelCost + maintenanceCost + otherCost);
    }

    if (fields.length === 0) return this.findById(id);

    params.push(id);
    const { rows } = await pool.query(
      `UPDATE expenses SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      params
    );
    return rows[0] || null;
  },

  async delete(id) {
    const { rows } = await pool.query(
      'DELETE FROM expenses WHERE id = $1 RETURNING id',
      [id]
    );
    return rows[0] || null;
  },

  async getTotalByVehicle(vehicleId) {
    const { rows } = await pool.query(
      `SELECT COALESCE(SUM(total_cost), 0) as total,
              COALESCE(SUM(fuel_cost), 0) as fuel_total,
              COALESCE(SUM(maintenance_cost), 0) as maintenance_total
       FROM expenses WHERE vehicle_id = $1`,
      [vehicleId]
    );
    return rows[0];
  },

  async getMonthlySummary(months = 12) {
    const { rows } = await pool.query(
      `SELECT DATE_TRUNC('month', expense_date) as month,
              expense_type,
              SUM(total_cost) as total,
              SUM(fuel_liters) as total_liters
       FROM expenses
       WHERE expense_date >= CURRENT_DATE - $1 * INTERVAL '1 month'
       GROUP BY DATE_TRUNC('month', expense_date), expense_type
       ORDER BY month DESC`,
      [months]
    );
    return rows;
  },

  async getCostPerKm(vehicleId) {
    const { rows } = await pool.query(
      `SELECT v.id, v.model, v.license_plate, v.odometer,
              COALESCE(SUM(e.total_cost), 0) as total_cost,
              CASE WHEN v.odometer > 0
                THEN ROUND(COALESCE(SUM(e.total_cost), 0) / v.odometer, 2)
                ELSE 0
              END as cost_per_km
       FROM vehicles v
       LEFT JOIN expenses e ON e.vehicle_id = v.id
       ${vehicleId ? 'WHERE v.id = $1' : ''}
       GROUP BY v.id, v.model, v.license_plate, v.odometer
       ORDER BY cost_per_km DESC`,
      vehicleId ? [vehicleId] : []
    );
    return rows;
  },
};

module.exports = Expense;
