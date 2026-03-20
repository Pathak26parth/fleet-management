const pool = require('../config/db');
const MaintenanceLog = require('../models/MaintenanceLog');
const Vehicle = require('../models/Vehicle');
const { BadRequestError, NotFoundError } = require('../utils/errors');

const maintenanceService = {
  async getAll(query) {
    const { limit, offset } = query;
    return MaintenanceLog.findAll({
      limit,
      offset,
      vehicleId: query.vehicleId,
      maintenanceType: query.maintenanceType,
      status: query.status,
    });
  },

  async getById(id) {
    const log = await MaintenanceLog.findById(id);
    if (!log) {
      throw new NotFoundError('Maintenance log not found');
    }
    return log;
  },

  async create(data) {
    const vehicle = await Vehicle.findById(data.vehicleId);
    if (!vehicle) {
      throw new NotFoundError('Vehicle not found');
    }

    if (vehicle.status === 'ON_TRIP') {
      throw new BadRequestError('Cannot add maintenance for a vehicle currently on a trip');
    }

    if (vehicle.status === 'RETIRED') {
      throw new BadRequestError('Cannot add maintenance for a retired vehicle');
    }

    // Use transaction: create log + update vehicle status to IN_SHOP
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const { rows } = await client.query(
        `INSERT INTO maintenance_logs (vehicle_id, maintenance_type, description, cost, odometer_at_service, scheduled_date, technician, parts_replaced, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [data.vehicleId, data.maintenanceType || 'preventive', data.description,
         data.cost || 0, data.odometerAtService || vehicle.odometer,
         data.scheduledDate, data.technician, data.partsReplaced,
         data.status || 'in_progress']
      );

      // Set vehicle to IN_SHOP
      await client.query(
        'UPDATE vehicles SET status = $1 WHERE id = $2',
        ['IN_SHOP', data.vehicleId]
      );

      await client.query('COMMIT');
      return rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async complete(id) {
    const log = await MaintenanceLog.findById(id);
    if (!log) {
      throw new NotFoundError('Maintenance log not found');
    }

    if (log.status === 'completed') {
      throw new BadRequestError('Maintenance is already completed');
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        "UPDATE maintenance_logs SET status = 'completed', completed_date = CURRENT_DATE WHERE id = $1",
        [id]
      );

      // Check if there are other active maintenance logs for this vehicle
      const { rows: activeCount } = await client.query(
        "SELECT COUNT(*) FROM maintenance_logs WHERE vehicle_id = $1 AND status != 'completed' AND id != $2",
        [log.vehicle_id, id]
      );

      // If no other active maintenance, set vehicle back to AVAILABLE
      if (parseInt(activeCount[0].count) === 0) {
        await client.query(
          "UPDATE vehicles SET status = 'AVAILABLE' WHERE id = $1",
          [log.vehicle_id]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return MaintenanceLog.findById(id);
  },

  async update(id, data) {
    const log = await MaintenanceLog.findById(id);
    if (!log) {
      throw new NotFoundError('Maintenance log not found');
    }
    return MaintenanceLog.update(id, data);
  },

  async delete(id) {
    const log = await MaintenanceLog.findById(id);
    if (!log) {
      throw new NotFoundError('Maintenance log not found');
    }
    return MaintenanceLog.delete(id);
  },

  async getPendingCount() {
    return MaintenanceLog.getPendingCount();
  },
};

module.exports = maintenanceService;
