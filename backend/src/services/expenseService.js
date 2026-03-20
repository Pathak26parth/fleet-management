const Expense = require('../models/Expense');
const Vehicle = require('../models/Vehicle');
const Trip = require('../models/Trip');
const { BadRequestError, NotFoundError } = require('../utils/errors');

const expenseService = {
  async getAll(query) {
    const { limit, offset } = query;
    return Expense.findAll({
      limit,
      offset,
      vehicleId: query.vehicleId,
      tripId: query.tripId,
      expenseType: query.expenseType,
      startDate: query.startDate,
      endDate: query.endDate,
    });
  },

  async getById(id) {
    const expense = await Expense.findById(id);
    if (!expense) {
      throw new NotFoundError('Expense not found');
    }
    return expense;
  },

  async create(data) {
    const vehicle = await Vehicle.findById(data.vehicleId);
    if (!vehicle) {
      throw new NotFoundError('Vehicle not found');
    }

    if (data.tripId) {
      const trip = await Trip.findById(data.tripId);
      if (!trip) {
        throw new NotFoundError('Trip not found');
      }
    }

    if (data.expenseType === 'fuel' && (!data.fuelLiters || !data.fuelCost)) {
      throw new BadRequestError('Fuel expenses require fuel_liters and fuel_cost');
    }

    return Expense.create(data);
  },

  async update(id, data) {
    const expense = await Expense.findById(id);
    if (!expense) {
      throw new NotFoundError('Expense not found');
    }
    return Expense.update(id, data);
  },

  async delete(id) {
    const expense = await Expense.findById(id);
    if (!expense) {
      throw new NotFoundError('Expense not found');
    }
    return Expense.delete(id);
  },

  async getVehicleCosts(vehicleId) {
    return Expense.getTotalByVehicle(vehicleId);
  },

  async getMonthlySummary(months) {
    return Expense.getMonthlySummary(months);
  },

  async getCostPerKm(vehicleId) {
    return Expense.getCostPerKm(vehicleId);
  },
};

module.exports = expenseService;
