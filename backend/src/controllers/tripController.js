const tripService = require('../services/tripService');
const { getPagination, paginatedResponse } = require('../utils/helpers');

const tripController = {
  async getAll(req, res, next) {
    try {
      const { page, limit, offset } = getPagination(req.query);
      const { rows, total } = await tripService.getAll({
        limit, offset,
        status: req.query.status,
        vehicleId: req.query.vehicleId,
        driverId: req.query.driverId,
      });
      res.json({ success: true, ...paginatedResponse(rows, total, page, limit) });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const trip = await tripService.getById(req.params.id);
      res.json({ success: true, data: trip });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const trip = await tripService.create({
        ...req.body,
        createdBy: req.user.id,
      });
      res.status(201).json({ success: true, data: trip });
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const trip = await tripService.update(req.params.id, req.body);
      res.json({ success: true, data: trip });
    } catch (err) {
      next(err);
    }
  },

  async dispatch(req, res, next) {
    try {
      const trip = await tripService.dispatch(req.params.id);
      // Emit real-time update
      if (req.app.get('io')) {
        req.app.get('io').emit('trip:dispatched', trip);
        req.app.get('io').emit('dashboard:update');
      }
      res.json({ success: true, data: trip });
    } catch (err) {
      next(err);
    }
  },

  async complete(req, res, next) {
    try {
      const trip = await tripService.complete(req.params.id, req.body);
      if (req.app.get('io')) {
        req.app.get('io').emit('trip:completed', trip);
        req.app.get('io').emit('dashboard:update');
      }
      res.json({ success: true, data: trip });
    } catch (err) {
      next(err);
    }
  },

  async cancel(req, res, next) {
    try {
      const trip = await tripService.cancel(req.params.id);
      if (req.app.get('io')) {
        req.app.get('io').emit('trip:cancelled', trip);
        req.app.get('io').emit('dashboard:update');
      }
      res.json({ success: true, data: trip });
    } catch (err) {
      next(err);
    }
  },

  async delete(req, res, next) {
    try {
      await tripService.delete(req.params.id);
      res.json({ success: true, message: 'Trip deleted successfully' });
    } catch (err) {
      next(err);
    }
  },

  async getRecent(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const trips = await tripService.getRecent(limit);
      res.json({ success: true, data: trips });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = tripController;
