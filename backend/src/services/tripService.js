const pool = require('../config/db');
const Trip = require('../models/Trip');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const driverService = require('./driverService');
const { BadRequestError, NotFoundError } = require('../utils/errors');

const tripService = {
  async getAll(query) {
    const { limit, offset } = query;
    return Trip.findAll({
      limit,
      offset,
      status: query.status,
      vehicleId: query.vehicleId,
      driverId: query.driverId,
    });
  },

  async getById(id) {
    const trip = await Trip.findById(id);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }
    return trip;
  },

  async create(data) {
    // Validate vehicle exists and is AVAILABLE
    const vehicle = await Vehicle.findById(data.vehicleId);
    if (!vehicle) {
      throw new NotFoundError('Vehicle not found');
    }
    if (vehicle.status !== 'AVAILABLE') {
      throw new BadRequestError(`Vehicle is not available (current status: ${vehicle.status})`);
    }

    // Validate cargo weight against vehicle capacity
    if (parseFloat(data.cargoWeight) > parseFloat(vehicle.capacity)) {
      throw new BadRequestError(
        `Cargo weight (${data.cargoWeight} kg) exceeds vehicle capacity (${vehicle.capacity} kg)`
      );
    }

    // Validate driver exists, is ON_DUTY, and is compliant
    const driver = await Driver.findById(data.driverId);
    if (!driver) {
      throw new NotFoundError('Driver not found');
    }
    if (driver.status !== 'ON_DUTY') {
      throw new BadRequestError(`Driver is not ON_DUTY (current status: ${driver.status})`);
    }
    if (driverService.isLicenseExpired(driver)) {
      throw new BadRequestError('Driver license has expired. Cannot assign to trip.');
    }

    return Trip.create(data);
  },

  async dispatch(id) {
    const trip = await Trip.findById(id);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }
    if (trip.status !== 'DRAFT') {
      throw new BadRequestError(`Trip can only be dispatched from DRAFT status (current: ${trip.status})`);
    }

    // Re-validate vehicle and driver availability
    const vehicle = await Vehicle.findById(trip.vehicle_id);
    if (vehicle.status !== 'AVAILABLE') {
      throw new BadRequestError(`Vehicle is no longer available (status: ${vehicle.status})`);
    }

    const driver = await Driver.findById(trip.driver_id);
    if (driver.status !== 'ON_DUTY') {
      throw new BadRequestError(`Driver is no longer ON_DUTY (status: ${driver.status})`);
    }

    // Use transaction for atomic status updates
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query('UPDATE trips SET status = $1, start_time = NOW() WHERE id = $2', ['DISPATCHED', id]);
      await client.query('UPDATE vehicles SET status = $1 WHERE id = $2', ['ON_TRIP', trip.vehicle_id]);

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return Trip.findById(id);
  },

  async complete(id, data) {
    const trip = await Trip.findById(id);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }
    if (trip.status !== 'DISPATCHED' && trip.status !== 'IN_PROGRESS') {
      throw new BadRequestError(`Trip can only be completed from DISPATCHED/IN_PROGRESS status (current: ${trip.status})`);
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Update trip status
      await client.query(
        'UPDATE trips SET status = $1, end_time = NOW(), distance = COALESCE($2, distance) WHERE id = $3',
        ['COMPLETED', data.distance, id]
      );

      // Set vehicle back to AVAILABLE and update odometer
      if (data.distance) {
        await client.query(
          'UPDATE vehicles SET status = $1, odometer = odometer + $2 WHERE id = $3',
          ['AVAILABLE', data.distance, trip.vehicle_id]
        );
      } else {
        await client.query(
          'UPDATE vehicles SET status = $1 WHERE id = $2',
          ['AVAILABLE', trip.vehicle_id]
        );
      }

      // Increment driver trip count
      await client.query(
        'UPDATE drivers SET total_trips = total_trips + 1, total_distance = total_distance + $1 WHERE id = $2',
        [data.distance || 0, trip.driver_id]
      );

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return Trip.findById(id);
  },

  async cancel(id) {
    const trip = await Trip.findById(id);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }
    if (trip.status === 'COMPLETED' || trip.status === 'CANCELLED') {
      throw new BadRequestError(`Cannot cancel a ${trip.status} trip`);
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query('UPDATE trips SET status = $1 WHERE id = $2', ['CANCELLED', id]);

      // If vehicle was ON_TRIP, set back to AVAILABLE
      if (trip.status === 'DISPATCHED' || trip.status === 'IN_PROGRESS') {
        await client.query(
          'UPDATE vehicles SET status = $1 WHERE id = $2',
          ['AVAILABLE', trip.vehicle_id]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return Trip.findById(id);
  },

  async update(id, data) {
    const trip = await Trip.findById(id);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }
    if (trip.status !== 'DRAFT') {
      throw new BadRequestError('Can only edit trips in DRAFT status');
    }

    if (data.cargoWeight) {
      const vehicle = await Vehicle.findById(trip.vehicle_id);
      if (parseFloat(data.cargoWeight) > parseFloat(vehicle.capacity)) {
        throw new BadRequestError(
          `Cargo weight (${data.cargoWeight} kg) exceeds vehicle capacity (${vehicle.capacity} kg)`
        );
      }
    }

    return Trip.update(id, data);
  },

  async delete(id) {
    const trip = await Trip.findById(id);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }
    if (trip.status !== 'DRAFT' && trip.status !== 'CANCELLED') {
      throw new BadRequestError('Can only delete trips in DRAFT or CANCELLED status');
    }
    return Trip.delete(id);
  },

  async getStatusCounts() {
    return Trip.getStatusCounts();
  },

  async getRecent(limit) {
    return Trip.getRecentTrips(limit);
  },
};

module.exports = tripService;
