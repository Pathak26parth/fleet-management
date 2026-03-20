const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 12);
    const managerPassword = await bcrypt.hash('password123', 12);

    const usersResult = await client.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role) VALUES
        ('admin@fleetops.com', $1, 'Admin', 'User', 'admin'),
        ('manager@fleetops.com', $2, 'Fleet', 'Manager', 'fleet_manager'),
        ('dispatcher@fleetops.com', $2, 'John', 'Dispatcher', 'dispatcher'),
        ('safety@fleetops.com', $2, 'Sarah', 'Safety', 'safety_officer'),
        ('finance@fleetops.com', $2, 'Mike', 'Finance', 'financial_analyst')
      ON CONFLICT (email) DO NOTHING
      RETURNING id, email, role
    `, [hashedPassword, managerPassword]);

    console.log(`Created ${usersResult.rowCount} users`);

    // Create vehicles
    const vehiclesResult = await client.query(`
      INSERT INTO vehicles (model, license_plate, capacity, odometer, vehicle_type, region, year, fuel_type, acquisition_cost, status) VALUES
        ('Volvo FH16', 'FL-1001', 25000, 45000, 'truck', 'North', 2022, 'diesel', 120000, 'AVAILABLE'),
        ('Mercedes Actros', 'FL-1002', 20000, 62000, 'truck', 'South', 2021, 'diesel', 115000, 'AVAILABLE'),
        ('Ford Transit', 'FL-2001', 3500, 28000, 'van', 'East', 2023, 'diesel', 42000, 'AVAILABLE'),
        ('Scania R500', 'FL-1003', 30000, 89000, 'truck', 'West', 2020, 'diesel', 135000, 'ON_TRIP'),
        ('MAN TGX', 'FL-1004', 22000, 55000, 'truck', 'North', 2022, 'diesel', 110000, 'IN_SHOP'),
        ('Iveco Daily', 'FL-2002', 4000, 15000, 'van', 'South', 2024, 'diesel', 38000, 'AVAILABLE'),
        ('DAF XF', 'FL-1005', 28000, 72000, 'truck', 'East', 2021, 'diesel', 125000, 'AVAILABLE'),
        ('Renault T', 'FL-1006', 24000, 41000, 'truck', 'West', 2023, 'diesel', 108000, 'AVAILABLE'),
        ('Toyota Hilux', 'FL-3001', 1500, 32000, 'pickup', 'North', 2023, 'gasoline', 35000, 'AVAILABLE'),
        ('Fuel Tanker X1', 'FL-4001', 35000, 95000, 'tanker', 'South', 2019, 'diesel', 180000, 'RETIRED')
      ON CONFLICT (license_plate) DO NOTHING
      RETURNING id, model, license_plate
    `);

    console.log(`Created ${vehiclesResult.rowCount} vehicles`);
    const vehicleIds = vehiclesResult.rows.map(v => v.id);

    // Create drivers
    const driversResult = await client.query(`
      INSERT INTO drivers (name, email, phone, license_number, license_expiry, status, safety_score) VALUES
        ('James Wilson', 'james@fleetops.com', '+1-555-0101', 'DL-2024-001', '2027-06-15', 'ON_DUTY', 95.5),
        ('Maria Garcia', 'maria@fleetops.com', '+1-555-0102', 'DL-2024-002', '2026-12-30', 'ON_DUTY', 92.0),
        ('Robert Chen', 'robert@fleetops.com', '+1-555-0103', 'DL-2024-003', '2027-03-20', 'ON_DUTY', 88.5),
        ('Emma Thompson', 'emma@fleetops.com', '+1-555-0104', 'DL-2024-004', '2026-08-10', 'OFF_DUTY', 97.0),
        ('David Kim', 'david@fleetops.com', '+1-555-0105', 'DL-2024-005', '2026-04-15', 'ON_DUTY', 78.5),
        ('Sofia Rodriguez', 'sofia@fleetops.com', '+1-555-0106', 'DL-2024-006', '2027-09-25', 'ON_DUTY', 91.0),
        ('Alex Johnson', 'alex@fleetops.com', '+1-555-0107', 'DL-2024-007', '2026-11-05', 'SUSPENDED', 65.0),
        ('Sarah Lee', 'sarah.lee@fleetops.com', '+1-555-0108', 'DL-2024-008', '2027-07-18', 'ON_DUTY', 94.5)
      ON CONFLICT (license_number) DO NOTHING
      RETURNING id, name
    `);

    console.log(`Created ${driversResult.rowCount} drivers`);
    const driverIds = driversResult.rows.map(d => d.id);

    // Create trips (only if we have vehicles and drivers)
    if (vehicleIds.length >= 4 && driverIds.length >= 4) {
      const tripsResult = await client.query(`
        INSERT INTO trips (vehicle_id, driver_id, origin, destination, cargo_weight, cargo_description, distance, status, start_time) VALUES
          ($1, $5, 'New York', 'Boston', 15000, 'Electronics', 350, 'COMPLETED', NOW() - INTERVAL '5 days'),
          ($2, $6, 'Chicago', 'Detroit', 12000, 'Auto Parts', 450, 'COMPLETED', NOW() - INTERVAL '3 days'),
          ($3, $7, 'Miami', 'Orlando', 2500, 'Medical Supplies', 380, 'COMPLETED', NOW() - INTERVAL '2 days'),
          ($4, $8, 'Los Angeles', 'San Francisco', 20000, 'Construction Materials', 615, 'DISPATCHED', NOW() - INTERVAL '1 day'),
          ($1, $5, 'Dallas', 'Houston', 18000, 'Food Products', 390, 'DRAFT', NULL),
          ($2, $6, 'Seattle', 'Portland', 10000, 'Furniture', 280, 'DRAFT', NULL)
        RETURNING id, origin, destination
      `, [vehicleIds[0], vehicleIds[1], vehicleIds[2], vehicleIds[3], driverIds[0], driverIds[1], driverIds[2], driverIds[3]]);

      console.log(`Created ${tripsResult.rowCount} trips`);

      // Update completed trips with end_time
      await client.query(`
        UPDATE trips SET end_time = start_time + INTERVAL '8 hours' WHERE status = 'COMPLETED'
      `);
    }

    // Create maintenance logs
    if (vehicleIds.length >= 5) {
      const maintResult = await client.query(`
        INSERT INTO maintenance_logs (vehicle_id, maintenance_type, description, cost, status, technician, scheduled_date) VALUES
          ($1, 'preventive', 'Oil change and filter replacement', 450, 'completed', 'John Tech', NOW() - INTERVAL '10 days'),
          ($2, 'reactive', 'Brake pad replacement', 1200, 'completed', 'Mike Mechanic', NOW() - INTERVAL '7 days'),
          ($3, 'preventive', 'Tire rotation and alignment', 350, 'pending', 'John Tech', NOW() + INTERVAL '3 days'),
          ($4, 'reactive', 'Engine diagnostic - check engine light', 800, 'in_progress', 'Sarah Engineer', NOW()),
          ($5, 'preventive', 'Transmission fluid change', 550, 'pending', 'Mike Mechanic', NOW() + INTERVAL '7 days')
        RETURNING id
      `, [vehicleIds[0], vehicleIds[1], vehicleIds[2], vehicleIds[3], vehicleIds[4]]);

      console.log(`Created ${maintResult.rowCount} maintenance logs`);
    }

    // Create expenses
    if (vehicleIds.length >= 4) {
      const expenseResult = await client.query(`
        INSERT INTO expenses (vehicle_id, expense_type, fuel_liters, fuel_cost, maintenance_cost, other_cost, total_cost, odometer_reading, expense_date, notes) VALUES
          ($1, 'fuel', 120, 180, 0, 0, 180, 45200, NOW() - INTERVAL '8 days', 'Regular diesel fill-up'),
          ($1, 'fuel', 95, 142.50, 0, 0, 142.50, 45500, NOW() - INTERVAL '4 days', 'Highway run refuel'),
          ($2, 'fuel', 110, 165, 0, 0, 165, 62400, NOW() - INTERVAL '6 days', 'Regular fill-up'),
          ($2, 'maintenance', 0, 0, 1200, 0, 1200, 62400, NOW() - INTERVAL '7 days', 'Brake repair costs'),
          ($3, 'fuel', 60, 90, 0, 0, 90, 28200, NOW() - INTERVAL '5 days', 'Van refuel'),
          ($3, 'toll', 0, 0, 0, 45, 45, 28300, NOW() - INTERVAL '3 days', 'Highway toll charges'),
          ($4, 'fuel', 150, 225, 0, 0, 225, 89500, NOW() - INTERVAL '2 days', 'Long-haul diesel'),
          ($4, 'insurance', 0, 0, 0, 850, 850, 89500, NOW() - INTERVAL '30 days', 'Monthly insurance premium'),
          ($1, 'fuel', 130, 195, 0, 0, 195, 45800, NOW() - INTERVAL '1 day', 'Latest refuel'),
          ($2, 'fuel', 100, 150, 0, 0, 150, 62800, NOW(), 'Today refuel')
        RETURNING id
      `, [vehicleIds[0], vehicleIds[1], vehicleIds[2], vehicleIds[3]]);

      console.log(`Created ${expenseResult.rowCount} expenses`);
    }

    await client.query('COMMIT');
    console.log('\nSeed completed successfully!');
    console.log('\nDemo Credentials:');
    console.log('  Admin:      admin@fleetops.com / admin123');
    console.log('  Manager:    manager@fleetops.com / password123');
    console.log('  Dispatcher: dispatcher@fleetops.com / password123');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
