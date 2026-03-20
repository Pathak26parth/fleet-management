const expenseService = require('../services/expenseService');
const { getPagination, paginatedResponse } = require('../utils/helpers');

const expenseController = {
  async getAll(req, res, next) {
    try {
      const { page, limit, offset } = getPagination(req.query);
      const { rows, total } = await expenseService.getAll({
        limit, offset,
        vehicleId: req.query.vehicleId,
        tripId: req.query.tripId,
        expenseType: req.query.expenseType,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
      });
      res.json({ success: true, ...paginatedResponse(rows, total, page, limit) });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const expense = await expenseService.getById(req.params.id);
      res.json({ success: true, data: expense });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const expense = await expenseService.create(req.body);
      res.status(201).json({ success: true, data: expense });
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const expense = await expenseService.update(req.params.id, req.body);
      res.json({ success: true, data: expense });
    } catch (err) {
      next(err);
    }
  },

  async delete(req, res, next) {
    try {
      await expenseService.delete(req.params.id);
      res.json({ success: true, message: 'Expense deleted successfully' });
    } catch (err) {
      next(err);
    }
  },

  async getVehicleCosts(req, res, next) {
    try {
      const costs = await expenseService.getVehicleCosts(req.params.vehicleId);
      res.json({ success: true, data: costs });
    } catch (err) {
      next(err);
    }
  },

  async getCostPerKm(req, res, next) {
    try {
      const data = await expenseService.getCostPerKm(req.query.vehicleId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = expenseController;
