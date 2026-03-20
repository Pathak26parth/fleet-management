const vehicleService = require('../services/vehicleService');
const { getPagination, paginatedResponse } = require('../utils/helpers');

const vehicleController = {
  async getAll(req, res, next) {
    try {
      const { page, limit, offset } = getPagination(req.query);
      const { rows, total } = await vehicleService.getAll({
        limit, offset,
        status: req.query.status,
        vehicleType: req.query.vehicleType,
        region: req.query.region,
        search: req.query.search,
      });
      res.json({ success: true, ...paginatedResponse(rows, total, page, limit) });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const vehicle = await vehicleService.getById(req.params.id);
      res.json({ success: true, data: vehicle });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const vehicle = await vehicleService.create(req.body);
      res.status(201).json({ success: true, data: vehicle });
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const vehicle = await vehicleService.update(req.params.id, req.body);
      res.json({ success: true, data: vehicle });
    } catch (err) {
      next(err);
    }
  },

  async updateStatus(req, res, next) {
    try {
      const vehicle = await vehicleService.updateStatus(req.params.id, req.body.status);
      res.json({ success: true, data: vehicle });
    } catch (err) {
      next(err);
    }
  },

  async delete(req, res, next) {
    try {
      await vehicleService.delete(req.params.id);
      res.json({ success: true, message: 'Vehicle deleted successfully' });
    } catch (err) {
      next(err);
    }
  },

  async getStatusCounts(req, res, next) {
    try {
      const counts = await vehicleService.getStatusCounts();
      res.json({ success: true, data: counts });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = vehicleController;
