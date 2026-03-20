const { Router } = require('express');
const Joi = require('joi');
const tripController = require('../controllers/tripController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { roles } = require('../config/auth');

const router = Router();

const createSchema = {
  body: Joi.object({
    vehicleId: Joi.string().uuid().required(),
    driverId: Joi.string().uuid().required(),
    origin: Joi.string().min(1).max(255).required(),
    destination: Joi.string().min(1).max(255).required(),
    cargoWeight: Joi.number().positive().required(),
    cargoDescription: Joi.string().max(500),
    distance: Joi.number().min(0),
    startTime: Joi.date().iso(),
    notes: Joi.string().max(1000),
  }),
};

const updateSchema = {
  body: Joi.object({
    origin: Joi.string().min(1).max(255),
    destination: Joi.string().min(1).max(255),
    cargoWeight: Joi.number().positive(),
    cargoDescription: Joi.string().max(500),
    distance: Joi.number().min(0),
    startTime: Joi.date().iso(),
    notes: Joi.string().max(1000),
  }),
};

const completeSchema = {
  body: Joi.object({
    distance: Joi.number().min(0),
  }),
};

router.use(authenticate);

router.get('/', tripController.getAll);
router.get('/recent', tripController.getRecent);
router.get('/:id', tripController.getById);
router.post('/', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.DISPATCHER), validate(createSchema), tripController.create);
router.put('/:id', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.DISPATCHER), validate(updateSchema), tripController.update);
router.post('/:id/dispatch', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.DISPATCHER), tripController.dispatch);
router.post('/:id/complete', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.DISPATCHER), validate(completeSchema), tripController.complete);
router.post('/:id/cancel', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.DISPATCHER), tripController.cancel);
router.delete('/:id', authorize(roles.ADMIN), tripController.delete);

module.exports = router;
