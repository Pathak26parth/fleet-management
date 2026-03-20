const driverService = require('../services/driverService');
const { getPagination, paginatedResponse } = require('../utils/helpers');

const driverController = {
  async getAll(req, res, next) {
    try {
      const { page, limit, offset } = getPagination(req.query);
      const { rows, total } = await driverService.getAll({
        limit, offset,
        status: req.query.status,
        search: req.query.search,
      });
      res.json({ success: true, ...paginatedResponse(rows, total, page, limit) });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const driver = await driverService.getById(req.params.id);
      res.json({ success: true, data: driver });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const driver = await driverService.create(req.body);
      res.status(201).json({ success: true, data: driver });
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const driver = await driverService.update(req.params.id, req.body);
      res.json({ success: true, data: driver });
    } catch (err) {
      next(err);
    }
  },

  async updateStatus(req, res, next) {
    try {
      const driver = await driverService.updateStatus(req.params.id, req.body.status);
      res.json({ success: true, data: driver });
    } catch (err) {
      next(err);
    }
  },

  async delete(req, res, next) {
    try {
      await driverService.delete(req.params.id);
      res.json({ success: true, message: 'Driver deleted successfully' });
    } catch (err) {
      next(err);
    }
  },

  async getExpiringLicenses(req, res, next) {
    try {
      const days = parseInt(req.query.days) || 30;
      const drivers = await driverService.getExpiringLicenses(days);
      res.json({ success: true, data: drivers });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = driverController;
