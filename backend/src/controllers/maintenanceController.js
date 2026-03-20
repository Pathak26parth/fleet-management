const maintenanceService = require('../services/maintenanceService');
const { getPagination, paginatedResponse } = require('../utils/helpers');

const maintenanceController = {
  async getAll(req, res, next) {
    try {
      const { page, limit, offset } = getPagination(req.query);
      const { rows, total } = await maintenanceService.getAll({
        limit, offset,
        vehicleId: req.query.vehicleId,
        maintenanceType: req.query.maintenanceType,
        status: req.query.status,
      });
      res.json({ success: true, ...paginatedResponse(rows, total, page, limit) });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const log = await maintenanceService.getById(req.params.id);
      res.json({ success: true, data: log });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const log = await maintenanceService.create(req.body);
      if (req.app.get('io')) {
        req.app.get('io').emit('maintenance:created', log);
        req.app.get('io').emit('dashboard:update');
      }
      res.status(201).json({ success: true, data: log });
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const log = await maintenanceService.update(req.params.id, req.body);
      res.json({ success: true, data: log });
    } catch (err) {
      next(err);
    }
  },

  async complete(req, res, next) {
    try {
      const log = await maintenanceService.complete(req.params.id);
      if (req.app.get('io')) {
        req.app.get('io').emit('maintenance:completed', log);
        req.app.get('io').emit('dashboard:update');
      }
      res.json({ success: true, data: log });
    } catch (err) {
      next(err);
    }
  },

  async delete(req, res, next) {
    try {
      await maintenanceService.delete(req.params.id);
      res.json({ success: true, message: 'Maintenance log deleted successfully' });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = maintenanceController;
