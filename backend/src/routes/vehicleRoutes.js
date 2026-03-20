const { Router } = require('express');
const Joi = require('joi');
const vehicleController = require('../controllers/vehicleController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { roles } = require('../config/auth');

const router = Router();

const createSchema = {
  body: Joi.object({
    model: Joi.string().min(1).max(150).required(),
    licensePlate: Joi.string().min(1).max(20).required(),
    capacity: Joi.number().positive().required(),
    odometer: Joi.number().min(0).default(0),
    vehicleType: Joi.string().valid('truck', 'van', 'trailer', 'tanker', 'pickup', 'bus'),
    region: Joi.string().max(100),
    year: Joi.number().integer().min(1900).max(2030),
    fuelType: Joi.string().valid('diesel', 'gasoline', 'electric', 'hybrid', 'cng'),
    acquisitionCost: Joi.number().min(0),
  }),
};

const updateSchema = {
  body: Joi.object({
    model: Joi.string().min(1).max(150),
    licensePlate: Joi.string().min(1).max(20),
    capacity: Joi.number().positive(),
    odometer: Joi.number().min(0),
    vehicleType: Joi.string().valid('truck', 'van', 'trailer', 'tanker', 'pickup', 'bus'),
    region: Joi.string().max(100),
    year: Joi.number().integer().min(1900).max(2030),
    fuelType: Joi.string().valid('diesel', 'gasoline', 'electric', 'hybrid', 'cng'),
    acquisitionCost: Joi.number().min(0),
  }),
};

const statusSchema = {
  body: Joi.object({
    status: Joi.string().valid('AVAILABLE', 'ON_TRIP', 'IN_SHOP', 'RETIRED').required(),
  }),
};

router.use(authenticate);

router.get('/', vehicleController.getAll);
router.get('/status-counts', vehicleController.getStatusCounts);
router.get('/:id', vehicleController.getById);
router.post('/', authorize(roles.ADMIN, roles.FLEET_MANAGER), validate(createSchema), vehicleController.create);
router.put('/:id', authorize(roles.ADMIN, roles.FLEET_MANAGER), validate(updateSchema), vehicleController.update);
router.patch('/:id/status', authorize(roles.ADMIN, roles.FLEET_MANAGER), validate(statusSchema), vehicleController.updateStatus);
router.delete('/:id', authorize(roles.ADMIN), vehicleController.delete);

module.exports = router;
