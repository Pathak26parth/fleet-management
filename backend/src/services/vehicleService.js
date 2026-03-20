const Vehicle = require('../models/Vehicle');
const { BadRequestError, NotFoundError, ConflictError } = require('../utils/errors');

const VALID_STATUSES = ['AVAILABLE', 'ON_TRIP', 'IN_SHOP', 'RETIRED'];
const VALID_TRANSITIONS = {
  AVAILABLE: ['ON_TRIP', 'IN_SHOP', 'RETIRED'],
  ON_TRIP: ['AVAILABLE', 'IN_SHOP'],
  IN_SHOP: ['AVAILABLE', 'RETIRED'],
  RETIRED: [],
};

const vehicleService = {
  async getAll(query) {
    const { limit, offset } = query;
    return Vehicle.findAll({
      limit,
      offset,
      status: query.status,
      vehicleType: query.vehicleType,
      region: query.region,
      search: query.search,
    });
  },

  async getById(id) {
    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      throw new NotFoundError('Vehicle not found');
    }
    return vehicle;
  },

  async create(data) {
    const existing = await Vehicle.findByLicensePlate(data.licensePlate);
    if (existing) {
      throw new ConflictError('Vehicle with this license plate already exists');
    }

    if (data.capacity <= 0) {
      throw new BadRequestError('Capacity must be greater than 0');
    }

    return Vehicle.create(data);
  },

  async update(id, data) {
    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      throw new NotFoundError('Vehicle not found');
    }

    if (data.licensePlate && data.licensePlate !== vehicle.license_plate) {
      const existing = await Vehicle.findByLicensePlate(data.licensePlate);
      if (existing) {
        throw new ConflictError('License plate already in use');
      }
    }

    return Vehicle.update(id, data);
  },

  async updateStatus(id, newStatus) {
    if (!VALID_STATUSES.includes(newStatus)) {
      throw new BadRequestError(`Invalid status: ${newStatus}`);
    }

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      throw new NotFoundError('Vehicle not found');
    }

    const allowedTransitions = VALID_TRANSITIONS[vehicle.status];
    if (!allowedTransitions.includes(newStatus)) {
      throw new BadRequestError(
        `Cannot transition from ${vehicle.status} to ${newStatus}. Allowed: ${allowedTransitions.join(', ')}`
      );
    }

    return Vehicle.updateStatus(id, newStatus);
  },

  async delete(id) {
    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      throw new NotFoundError('Vehicle not found');
    }

    if (vehicle.status === 'ON_TRIP') {
      throw new BadRequestError('Cannot delete a vehicle that is currently on a trip');
    }

    return Vehicle.delete(id);
  },

  async getStatusCounts() {
    return Vehicle.getStatusCounts();
  },

  async getByType() {
    return Vehicle.getByType();
  },
};

module.exports = vehicleService;
