const { Router } = require('express');
const Joi = require('joi');
const driverController = require('../controllers/driverController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { roles } = require('../config/auth');

const router = Router();

const createSchema = {
  body: Joi.object({
    name: Joi.string().min(1).max(150).required(),
    email: Joi.string().email(),
    phone: Joi.string().max(20),
    licenseNumber: Joi.string().min(1).max(50).required(),
    licenseExpiry: Joi.date().iso().required(),
    status: Joi.string().valid('ON_DUTY', 'OFF_DUTY', 'SUSPENDED'),
    safetyScore: Joi.number().min(0).max(100),
  }),
};

const updateSchema = {
  body: Joi.object({
    name: Joi.string().min(1).max(150),
    email: Joi.string().email(),
    phone: Joi.string().max(20),
    licenseNumber: Joi.string().min(1).max(50),
    licenseExpiry: Joi.date().iso(),
    safetyScore: Joi.number().min(0).max(100),
  }),
};

const statusSchema = {
  body: Joi.object({
    status: Joi.string().valid('ON_DUTY', 'OFF_DUTY', 'SUSPENDED').required(),
  }),
};

router.use(authenticate);

router.get('/', driverController.getAll);
router.get('/expiring-licenses', driverController.getExpiringLicenses);
router.get('/:id', driverController.getById);
router.post('/', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.SAFETY_OFFICER), validate(createSchema), driverController.create);
router.put('/:id', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.SAFETY_OFFICER), validate(updateSchema), driverController.update);
router.patch('/:id/status', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.SAFETY_OFFICER), validate(statusSchema), driverController.updateStatus);
router.delete('/:id', authorize(roles.ADMIN), driverController.delete);

module.exports = router;
