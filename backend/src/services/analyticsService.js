const pool = require('../config/db');

const analyticsService = {
  async getDashboardKPIs() {
    const client = await pool.connect();
    try {
      // Active fleet (ON_TRIP vehicles)
      const { rows: activeFleet } = await client.query(
        "SELECT COUNT(*) as count FROM vehicles WHERE status = 'ON_TRIP'"
      );

      // Total vehicles
      const { rows: totalVehicles } = await client.query(
        "SELECT COUNT(*) as count FROM vehicles WHERE status != 'RETIRED'"
      );

      // Maintenance alerts (IN_SHOP)
      const { rows: maintenanceAlerts } = await client.query(
        "SELECT COUNT(*) as count FROM vehicles WHERE status = 'IN_SHOP'"
      );

      // Utilization rate
      const total = parseInt(totalVehicles[0].count) || 1;
      const active = parseInt(activeFleet[0].count);
      const utilizationRate = ((active / total) * 100).toFixed(1);

      // Pending cargo (DRAFT + DISPATCHED trips)
      const { rows: pendingCargo } = await client.query(
        "SELECT COUNT(*) as count FROM trips WHERE status IN ('DRAFT', 'DISPATCHED')"
      );

      // Available vehicles
      const { rows: availableVehicles } = await client.query(
        "SELECT COUNT(*) as count FROM vehicles WHERE status = 'AVAILABLE'"
      );

      // Total drivers on duty
      const { rows: onDutyDrivers } = await client.query(
        "SELECT COUNT(*) as count FROM drivers WHERE status = 'ON_DUTY'"
      );

      // Completed trips this month
      const { rows: monthTrips } = await client.query(
        `SELECT COUNT(*) as count FROM trips
         WHERE status = 'COMPLETED' AND end_time >= DATE_TRUNC('month', CURRENT_DATE)`
      );

      // Total expenses this month
      const { rows: monthExpenses } = await client.query(
        `SELECT COALESCE(SUM(total_cost), 0) as total FROM expenses
         WHERE expense_date >= DATE_TRUNC('month', CURRENT_DATE)`
      );

      return {
        activeFleet: parseInt(activeFleet[0].count),
        totalVehicles: parseInt(totalVehicles[0].count),
        maintenanceAlerts: parseInt(maintenanceAlerts[0].count),
        utilizationRate: parseFloat(utilizationRate),
        pendingCargo: parseInt(pendingCargo[0].count),
        availableVehicles: parseInt(availableVehicles[0].count),
        onDutyDrivers: parseInt(onDutyDrivers[0].count),
        completedTripsThisMonth: parseInt(monthTrips[0].count),
        totalExpensesThisMonth: parseFloat(monthExpenses[0].total),
      };
    } finally {
      client.release();
    }
  },

  async getFuelEfficiency() {
    const { rows } = await pool.query(
      `SELECT v.id, v.model, v.license_plate,
              COALESCE(SUM(e.fuel_liters), 0) as total_liters,
              COALESCE(SUM(t.distance), 0) as total_distance,
              CASE WHEN COALESCE(SUM(e.fuel_liters), 0) > 0
                THEN ROUND(COALESCE(SUM(t.distance), 0) / SUM(e.fuel_liters), 2)
                ELSE 0
              END as km_per_liter
       FROM vehicles v
       LEFT JOIN expenses e ON e.vehicle_id = v.id AND e.expense_type = 'fuel'
       LEFT JOIN trips t ON t.vehicle_id = v.id AND t.status = 'COMPLETED'
       GROUP BY v.id, v.model, v.license_plate
       HAVING COALESCE(SUM(e.fuel_liters), 0) > 0
       ORDER BY km_per_liter DESC`
    );
    return rows;
  },

  async getVehicleROI() {
    const { rows } = await pool.query(
      `SELECT v.id, v.model, v.license_plate, v.acquisition_cost,
              COALESCE(SUM(e.total_cost), 0) as total_expenses,
              COUNT(DISTINCT t.id) as total_trips,
              COALESCE(SUM(t.distance), 0) as total_distance,
              CASE WHEN v.acquisition_cost > 0
                THEN ROUND((COALESCE(SUM(t.distance), 0) * 2.5 - COALESCE(SUM(e.total_cost), 0) - v.acquisition_cost) / v.acquisition_cost * 100, 2)
                ELSE 0
              END as roi_percentage
       FROM vehicles v
       LEFT JOIN expenses e ON e.vehicle_id = v.id
       LEFT JOIN trips t ON t.vehicle_id = v.id AND t.status = 'COMPLETED'
       GROUP BY v.id, v.model, v.license_plate, v.acquisition_cost
       ORDER BY roi_percentage DESC`
    );
    return rows;
  },

  async getCostTrends(months = 6) {
    const { rows } = await pool.query(
      `SELECT DATE_TRUNC('month', expense_date) as month,
              expense_type,
              SUM(total_cost) as total,
              COUNT(*) as count
       FROM expenses
       WHERE expense_date >= CURRENT_DATE - $1 * INTERVAL '1 month'
       GROUP BY DATE_TRUNC('month', expense_date), expense_type
       ORDER BY month ASC, expense_type`,
      [months]
    );
    return rows;
  },

  async getDriverPerformance() {
    const { rows } = await pool.query(
      `SELECT d.id, d.name, d.safety_score, d.total_trips, d.total_distance,
              d.license_expiry, d.status,
              CASE WHEN d.total_trips > 0
                THEN ROUND(d.total_distance / d.total_trips, 2)
                ELSE 0
              END as avg_distance_per_trip
       FROM drivers d
       ORDER BY d.safety_score DESC, d.total_trips DESC`
    );
    return rows;
  },

  async getFleetSummary() {
    const { rows: vehiclesByStatus } = await pool.query(
      'SELECT status, COUNT(*) as count FROM vehicles GROUP BY status'
    );

    const { rows: vehiclesByType } = await pool.query(
      'SELECT vehicle_type, COUNT(*) as count FROM vehicles GROUP BY vehicle_type'
    );

    const { rows: driversByStatus } = await pool.query(
      'SELECT status, COUNT(*) as count FROM drivers GROUP BY status'
    );

    const { rows: tripsByStatus } = await pool.query(
      'SELECT status, COUNT(*) as count FROM trips GROUP BY status'
    );

    return {
      vehiclesByStatus,
      vehiclesByType,
      driversByStatus,
      tripsByStatus,
    };
  },

  async getReportData(type, startDate, endDate) {
    let query;
    const params = [];

    switch (type) {
      case 'expenses':
        query = `
          SELECT e.expense_date, e.expense_type, e.fuel_liters, e.fuel_cost,
                 e.maintenance_cost, e.other_cost, e.total_cost,
                 v.model as vehicle, v.license_plate
          FROM expenses e
          JOIN vehicles v ON e.vehicle_id = v.id
          WHERE 1=1
        `;
        if (startDate) {
          params.push(startDate);
          query += ` AND e.expense_date >= $${params.length}`;
        }
        if (endDate) {
          params.push(endDate);
          query += ` AND e.expense_date <= $${params.length}`;
        }
        query += ' ORDER BY e.expense_date DESC';
        break;

      case 'trips':
        query = `
          SELECT t.start_time, t.end_time, t.origin, t.destination,
                 t.cargo_weight, t.distance, t.status,
                 v.model as vehicle, v.license_plate,
                 d.name as driver
          FROM trips t
          JOIN vehicles v ON t.vehicle_id = v.id
          JOIN drivers d ON t.driver_id = d.id
          WHERE 1=1
        `;
        if (startDate) {
          params.push(startDate);
          query += ` AND t.start_time >= $${params.length}`;
        }
        if (endDate) {
          params.push(endDate);
          query += ` AND t.end_time <= $${params.length}`;
        }
        query += ' ORDER BY t.start_time DESC';
        break;

      case 'maintenance':
        query = `
          SELECT ml.maintenance_type, ml.description, ml.cost, ml.status,
                 ml.scheduled_date, ml.completed_date, ml.technician,
                 v.model as vehicle, v.license_plate
          FROM maintenance_logs ml
          JOIN vehicles v ON ml.vehicle_id = v.id
          WHERE 1=1
        `;
        if (startDate) {
          params.push(startDate);
          query += ` AND ml.scheduled_date >= $${params.length}`;
        }
        if (endDate) {
          params.push(endDate);
          query += ` AND ml.scheduled_date <= $${params.length}`;
        }
        query += ' ORDER BY ml.scheduled_date DESC';
        break;

      default:
        return [];
    }

    const { rows } = await pool.query(query, params);
    return rows;
  },
};

module.exports = analyticsService;
