const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'fleet_management',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create admin user
    const passwordHash = await bcrypt.hash('admin123', 12);
    await client.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO NOTHING
    `, ['admin@fleetops.com', passwordHash, 'Admin', 'User', 'admin']);

    // Create demo users for each role
    const roles = [
      { email: 'manager@fleetops.com', first: 'Fleet', last: 'Manager', role: 'fleet_manager' },
      { email: 'dispatch@fleetops.com', first: 'John', last: 'Dispatcher', role: 'dispatcher' },
      { email: 'safety@fleetops.com', first: 'Sarah', last: 'Safety', role: 'safety_officer' },
      { email: 'finance@fleetops.com', first: 'Mike', last: 'Finance', role: 'financial_analyst' },
    ];

    for (const u of roles) {
      const hash = await bcrypt.hash('password123', 12);
      await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (email) DO NOTHING
      `, [u.email, hash, u.first, u.last, u.role]);
    }

    // Seed vehicles
    const vehicles = [
      { model: 'Volvo FH16', plate: 'FL-1001', capacity: 25000, type: 'truck', region: 'North', year: 2023, fuel: 'diesel', cost: 120000 },
      { model: 'Mercedes Actros', plate: 'FL-1002', capacity: 20000, type: 'truck', region: 'South', year: 2022, fuel: 'diesel', cost: 115000 },
      { model: 'Ford Transit', plate: 'FL-2001', capacity: 3500, type: 'van', region: 'East', year: 2024, fuel: 'diesel', cost: 45000 },
      { model: 'Scania R500', plate: 'FL-1003', capacity: 30000, type: 'trailer', region: 'West', year: 2023, fuel: 'diesel', cost: 140000 },
      { model: 'MAN TGX', plate: 'FL-1004', capacity: 22000, type: 'truck', region: 'North', year: 2021, fuel: 'diesel', cost: 110000 },
      { model: 'Isuzu NPR', plate: 'FL-2002', capacity: 5000, type: 'van', region: 'South', year: 2024, fuel: 'gasoline', cost: 55000 },
      { model: 'Kenworth T680', plate: 'FL-1005', capacity: 28000, type: 'truck', region: 'East', year: 2022, fuel: 'diesel', cost: 135000 },
      { model: 'Peterbilt 579', plate: 'FL-1006', capacity: 26000, type: 'tanker', region: 'West', year: 2023, fuel: 'diesel', cost: 150000 },
    ];

    for (const v of vehicles) {
      await client.query(`
        INSERT INTO vehicles (model, license_plate, capacity, vehicle_type, region, year, fuel_type, acquisition_cost, odometer)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (license_plate) DO NOTHING
      `, [v.model, v.plate, v.capacity, v.type, v.region, v.year, v.fuel, v.cost, Math.floor(Math.random() * 50000)]);
    }

    // Seed drivers
    const drivers = [
      { name: 'James Wilson', email: 'james@fleetops.com', phone: '555-0101', license: 'DL-10001', expiry: '2027-06-15', status: 'ON_DUTY', score: 95.5 },
      { name: 'Maria Garcia', email: 'maria@fleetops.com', phone: '555-0102', license: 'DL-10002', expiry: '2026-12-01', status: 'ON_DUTY', score: 98.0 },
      { name: 'Robert Chen', email: 'robert@fleetops.com', phone: '555-0103', license: 'DL-10003', expiry: '2027-03-20', status: 'ON_DUTY', score: 88.5 },
      { name: 'Lisa Thompson', email: 'lisa@fleetops.com', phone: '555-0104', license: 'DL-10004', expiry: '2026-09-30', status: 'OFF_DUTY', score: 92.0 },
      { name: 'David Park', email: 'david@fleetops.com', phone: '555-0105', license: 'DL-10005', expiry: '2027-01-15', status: 'ON_DUTY', score: 97.0 },
      { name: 'Anna Kowalski', email: 'anna@fleetops.com', phone: '555-0106', license: 'DL-10006', expiry: '2025-08-01', status: 'SUSPENDED', score: 65.0 },
    ];

    for (const d of drivers) {
      await client.query(`
        INSERT INTO drivers (name, email, phone, license_number, license_expiry, status, safety_score)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (license_number) DO NOTHING
      `, [d.name, d.email, d.phone, d.license, d.expiry, d.status, d.score]);
    }

    await client.query('COMMIT');
    console.log('Seed data inserted successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed error:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
